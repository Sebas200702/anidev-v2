// @vitest-environment happy-dom
import { initAnonymousNotice } from '@components/anonymous-notice/script'
import { clearCachedShell, SHELL_STORAGE_KEY } from '@utils/client-session'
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
  return document.querySelector<HTMLElement>('[data-anonymous-notice]')!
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
    initAnonymousNotice()
    expect(el.hidden).toBe(false)
  })

  it('stays hidden for a real user and for a visitor', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, shell(undefined))
    const el = render()
    initAnonymousNotice()
    expect(el.hidden).toBe(true)
    clearCachedShell()
    const el2 = render()
    initAnonymousNotice()
    expect(el2.hidden).toBe(true)
  })

  it('hides what is marked data-hide-for-guest while it shows', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, shell(true))
    const el = render()
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div data-hide-for-guest>Saved only here</div>'
    )
    initAnonymousNotice()
    expect(el.hidden).toBe(false)
    expect(
      document.querySelector<HTMLElement>('[data-hide-for-guest]')?.hidden
    ).toBe(true)
  })

  it('appears when a guest session is created later on the same page', () => {
    const el = render()
    const dispose = initAnonymousNotice()
    expect(el.hidden).toBe(true)
    clearCachedShell()
    localStorage.setItem(SHELL_STORAGE_KEY, shell(true))
    document.dispatchEvent(new CustomEvent('anidev:shell-changed'))
    expect(el.hidden).toBe(false)
    dispose()
  })
})
