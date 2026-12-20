// @vitest-environment happy-dom
import { initAuthForm } from '@auth/components/auth-form/script'
import {
  fire,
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
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const PASSPHRASE = 'lantern-orbit-walnut'
const PAUSE_MS = 300
const secret = '[name="password"]'
const repeated = '[name="confirmPassword"]'

const render = (mode: 'login' | 'register') => {
  const isNew = mode === 'register'
  document.body.innerHTML = `
    <form data-auth-form="${mode}" data-next="/music">
      ${isNew ? field('name') : ''}${field('email')}
      ${field('password', 'password')}
      <div data-password-meter>${'<i data-meter-segment></i>'.repeat(12)}
        <b data-meter-note></b><b data-meter-label></b></div>
      ${isNew ? field('confirmPassword', 'password') : ''}${formEnd}
    </form>`
  return initAuthForm()
}
const fillNew = () => {
  type('[name="name"]', 'Hana')
  type('[name="email"]', 'hana@example.com')
  type(secret, PASSPHRASE)
  type(repeated, PASSPHRASE)
}
const getNote = () => get('[data-meter-note]').textContent
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('signs in once and opens the next page', async () => {
  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  render('login')
  type('[name="email"]', 'hana@example.com')
  type(secret, 'short')
  submit()
  submit()
  await wait()
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/auth/login')
  expect(assign).toHaveBeenCalledWith('/music')
})

it('explains a rejection and lets the visitor try again', async () => {
  stubFetch({ status: 401, body: { code: 'AUTH_INVALID_TOKEN' } })
  render('login')
  type('[name="email"]', 'hana@example.com')
  type(secret, 'wrong')
  submit()
  await wait()
  expect(getAlert()).not.toBe('')
  expect(get<HTMLButtonElement>('[type=submit]').disabled).toBe(false)
  type(secret, 'other')
  expect(getAlert()).toBe('')
})

it('shows and hides what is typed', () => {
  render('login')
  const toggle = get('[data-field="password"] button')
  toggle.click()
  expect(get<HTMLInputElement>(secret).type).toBe('text')
  toggle.click()
  expect(get<HTMLInputElement>(secret).type).toBe('password')
})

it('does nothing without the form or once disposed', async () => {
  const fetchMock = stubFetch({})
  render('login')?.()
  submit()
  await wait()
  expect(fetchMock).not.toHaveBeenCalled()
  document.body.innerHTML = ''
  expect(initAuthForm()).toBeUndefined()
})

it('points at every wrong field and sends nothing', () => {
  const fetchMock = stubFetch({})
  render('register')
  type('[name="email"]', 'hana')
  submit()
  expect(getFieldError('name')).not.toBe('')
  expect(getFieldError('email')).not.toBe('')
  expect(document.activeElement).toBe(get('[name="name"]'))
  expect(fetchMock).not.toHaveBeenCalled()
})

it('warns about a repetition that differs', () => {
  render('register')
  fire(repeated, 'focusout')
  expect(getFieldError('confirmPassword')).toBe('')
  type(secret, 'lantern-x')
  type(repeated, 'lantern')
  fire(repeated, 'focusout')
  expect(getFieldError('confirmPassword')).toMatch(/match/)
  type(secret, 'lantern')
  expect(getFieldError('confirmPassword')).toBe('')
})

it('rates what is typed after a pause', async () => {
  const fetchMock = stubFetch({ body: { data: { score: 4, isStrong: true } } })
  render('register')
  type(secret, 'lant')
  expect(document.querySelectorAll('[data-on="true"]')).toHaveLength(4)
  type(secret, PASSPHRASE)
  type(secret, `${PASSPHRASE}!`)
  await wait(PAUSE_MS)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(get('[data-field="password"]').dataset.state).toBe('valid')
})

it('does not block when it cannot be rated', async () => {
  stubFetch({ status: 429 })
  render('register')
  type(secret, PASSPHRASE)
  await wait(PAUSE_MS)
  expect(getNote()).toBe('')
})

it('puts a rejection on its field', async () => {
  stubFetch({ status: 400, body: { code: 'PASSWORD_BREACHED' } })
  render('register')
  fillNew()
  submit()
  await wait()
  expect(getFieldError('password')).not.toBe('')
  expect(getAlert()).toBe('')
})

it('keeps the rejection until the password is edited, even if a rating is pending', async () => {
  stubFetch(
    { status: 400, body: { code: 'PASSWORD_BREACHED' } },
    { body: { data: { score: 4, isStrong: true } } }
  )
  render('register')
  fillNew()
  submit()
  await wait(PAUSE_MS * 2)
  expect(getFieldError('password')).not.toBe('')
  expect(get('[data-field="password"]').dataset.state).toBe('error')
  type(secret, `${PASSPHRASE}!`)
  expect(getFieldError('password')).toBe('')
})

it('says when AniDev cannot be reached', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  render('register')
  fillNew()
  submit()
  await wait(PAUSE_MS)
  expect(getAlert()).toMatch(/connection/)
})
