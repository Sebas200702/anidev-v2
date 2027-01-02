// @vitest-environment happy-dom
/** Specs of the TV that shows a code and waits for the phone. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runDeviceCode } from '@auth/components/device-code/script'

const link = (userCode: string) => ({
  deviceCode: `secret of ${userCode}`,
  userCode,
  qr: { size: 33, path: 'M2 2h7v1H2z' },
  expiresInSeconds: 600,
  intervalSeconds: 5,
})
const request = vi.fn()
const answers = (...list: unknown[]) => {
  for (const data of list)
    request.mockResolvedValueOnce(Response.json({ data }))
}
const setUp = () => {
  document.body.innerHTML = `
    <section data-device-code data-next-href="/tv">
      <svg data-device-qr><path></path></svg>
      <output data-device-user-code></output><p data-device-status></p>
    </section>`
  const root = document.querySelector<HTMLElement>('[data-device-code]')
  if (!root) throw new Error('no root')
  return root
}
const shown = () =>
  document.querySelector('[data-device-user-code]')?.textContent

beforeEach(() => {
  vi.useFakeTimers()
  request.mockReset()
  vi.stubGlobal('fetch', request)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('runDeviceCode', () => {
  it('opens the next page once the phone approves', async () => {
    const open = vi.fn()
    const root = setUp()
    answers(link('AAAA-2222'), { status: 'pending' }, { status: 'approved' })
    const run = runDeviceCode(root, new AbortController().signal, open)
    await vi.advanceTimersByTimeAsync(0)
    expect(shown()).toBe('AAAA-2222')
    expect(root.querySelector('path')?.getAttribute('d')).toBe('M2 2h7v1H2z')
    await vi.advanceTimersByTimeAsync(5000)
    expect(open).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(5000)
    await run
    expect(open).toHaveBeenCalledWith('/tv')
  })

  it('keeps waiting when one question fails', async () => {
    const open = vi.fn()
    answers(link('AAAA-2222'))
    request.mockRejectedValueOnce(new Error('offline'))
    answers({ status: 'approved' })
    const run = runDeviceCode(setUp(), new AbortController().signal, open)
    await vi.advanceTimersByTimeAsync(10_000)
    await run
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('shows another code after a refusal, and stops with the page', async () => {
    const open = vi.fn()
    const page = new AbortController()
    answers(link('AAAA-2222'), { status: 'denied' }, link('BBBB-3333'))
    const run = runDeviceCode(setUp(), page.signal, open)
    await vi.advanceTimersByTimeAsync(5000)
    expect(shown()).toBe('BBBB-3333')
    page.abort()
    answers({ status: 'approved' })
    await vi.advanceTimersByTimeAsync(5000)
    await run
    expect(open).not.toHaveBeenCalled()
  })
})
