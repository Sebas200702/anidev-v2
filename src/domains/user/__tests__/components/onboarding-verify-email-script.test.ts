// @vitest-environment happy-dom
import {
  get,
  getAlert,
  getFieldError,
  submit,
  type,
} from '@shared/__tests__/support/form-events'
import {
  field,
  formEnd,
  stubFetch,
  stubNavigation,
} from '@shared/__tests__/support/form-page'
import { initVerifyEmail } from '@user/components/onboarding-verify-email/script'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const render = (sent = '') => {
  document.body.innerHTML = `<form data-verify-email data-next="/" ${sent}>
    ${field('code')}<button type="button" data-resend></button>
    <p data-send-status></p>${formEnd}</form>`
  return initVerifyEmail()
}
const SENT = 'data-sent data-retry-after="60"'
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms)
const getResend = () => get<HTMLButtonElement>('[data-resend]')

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('sends the code on arrival and counts down to another', async () => {
  const fetchMock = stubFetch({ body: { data: { retryAfter: 2 } } })
  render()
  await wait()
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(get('[data-send-status]').textContent).toBe('Code sent.')
  expect(getResend().disabled).toBe(true)
  await wait(2000)
  expect(getResend().disabled).toBe(false)
  getResend().click()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it.each([
  [
    { status: 429, headers: { 'Retry-After': '120' } },
    /several codes/,
    '2 min',
  ],
  [{ status: 429 }, /several codes/, '60 s'],
  [{ status: 500 }, /could not send/, ''],
])('explains a code that was not sent: %j', async (answer, text, left) => {
  stubFetch(answer)
  render()
  await wait()
  expect(getAlert()).toMatch(text)
  expect(getResend().textContent).toContain(left)
})

it('checks the code as soon as it is complete', async () => {
  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  render(SENT)
  expect(fetchMock).not.toHaveBeenCalled()
  submit()
  expect(getFieldError('code')).not.toBe('')
  type('[name="code"]', '12-34 567')
  await wait()
  expect(String(fetchMock.mock.calls[0]?.[1]?.body)).toContain('123456')
  expect(assign).toHaveBeenCalledWith('/')
})

it('says what is wrong with the code', async () => {
  stubFetch({ status: 400, body: { code: 'VERIFICATION_CODE_EXPIRED' } })
  render(SENT)
  type('[name="code"]', '123456')
  await wait()
  expect(getFieldError('code')).toMatch(/no longer works/)
})

it('survives being offline, and does nothing on other pages', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  const dispose = render()
  await wait()
  expect(getAlert()).toMatch(/connection/)
  type('[name="code"]', '123456')
  await wait()
  expect(getFieldError('code')).toMatch(/connection/)
  dispose?.()
  document.body.innerHTML = ''
  expect(initVerifyEmail()).toBeUndefined()
})
