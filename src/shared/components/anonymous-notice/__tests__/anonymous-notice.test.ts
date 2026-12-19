// @vitest-environment happy-dom
import { syncGuestNotice } from '@components/anonymous-notice/script'
import {
  clearCachedShell,
  initClientShell,
  SHELL_STORAGE_KEY,
} from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const shell = (isAnonymous?: boolean) =>
  JSON.stringify({
    user: {
      id: 'u',
      name: 'N',
      email: 'e@x.y',
      avatar: null,
      canVerifyEmail: false,
      isAnonymous,
    },
    appearance: { themeCss: '', themeMode: 'dark' },
  })

const render = () => {
  document.body.innerHTML =
    '<aside data-anonymous-notice hidden><p>Create an account so you don\'t lose your data</p><a href="/register">Create account</a></aside>'
  const notice = document.querySelector<HTMLElement>('[data-anonymous-notice]')
  if (!notice) throw new Error('notice missing')
  return notice
}

beforeEach(() => {
  installMemoryStorage()
  clearCachedShell()
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => {}))
  )
})
afterEach(() => {
  clearCachedShell()
  vi.unstubAllGlobals()
})

describe('anonymous notice', () => {
  it('shows only when the shell user is anonymous', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, shell(true))
    const el = render()
    syncGuestNotice()
    expect(el.hidden).toBe(false)
  })

  it('stays hidden for a real user and for a visitor', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, shell(undefined))
    const el = render()
    syncGuestNotice()
    expect(el.hidden).toBe(true)
    clearCachedShell()
    const el2 = render()
    syncGuestNotice()
    expect(el2.hidden).toBe(true)
  })

  it('hides what is marked data-hide-for-guest while it shows', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, shell(true))
    const el = render()
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div data-hide-for-guest>Saved only here</div>'
    )
    syncGuestNotice()
    expect(el.hidden).toBe(false)
    expect(
      document.querySelector<HTMLElement>('[data-hide-for-guest]')?.hidden
    ).toBe(true)
  })

  it('appears when a guest session is created later on the same page', () => {
    const el = render()
    initClientShell()
    expect(el.hidden).toBe(true)
    storeAnonymousShell('anon-1')
    expect(el.hidden).toBe(false)
  })
})
