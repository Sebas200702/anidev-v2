// @vitest-environment happy-dom
import {
  type ClientShellData,
  ACCOUNT_LOADED_EVENT,
  clearCachedShell,
  initClientShell,
  isRealUser,
  loadClientShell,
  readCachedShell,
  SHELL_STORAGE_KEY,
} from '@utils/client-session'
import { syncHeaderAuth } from '@utils/client-session/header'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMemoryStorage } from './memory-storage'

const ANON: ClientShellData = {
  user: {
    id: 'anon-1',
    name: 'Guest',
    email: '',
    avatar: null,
    canVerifyEmail: false,
    isAnonymous: true,
  },
  appearance: { themeCss: '', themeMode: 'dark' },
}
const REAL: ClientShellData = {
  user: {
    ...ANON.user,
    id: 'u1',
    name: 'Hana',
    email: 'h@x.y',
    isAnonymous: undefined,
  },
  appearance: ANON.appearance,
}

beforeEach(() => {
  installMemoryStorage()
  document.body.innerHTML = ''
  clearCachedShell()
})
afterEach(() => {
  clearCachedShell()
  vi.unstubAllGlobals()
})

describe('isRealUser', () => {
  it('is true only for an existing, non-anonymous user', () => {
    expect(isRealUser(null)).toBe(false)
    expect(isRealUser(undefined)).toBe(false)
    expect(isRealUser({ isAnonymous: true })).toBe(false)
    expect(isRealUser({ isAnonymous: false })).toBe(true)
    // Shells cached before the flag existed are real accounts.
    expect(isRealUser({})).toBe(true)
    expect(isRealUser(REAL.user)).toBe(true)
    expect(isRealUser(ANON.user)).toBe(false)
  })
})

describe('shell validation of isAnonymous', () => {
  it('keeps the flag and accepts shells without it', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(ANON))
    expect(readCachedShell()?.user.isAnonymous).toBe(true)
    clearCachedShell()
    localStorage.setItem(
      SHELL_STORAGE_KEY,
      JSON.stringify({
        user: { ...ANON.user, isAnonymous: undefined },
        appearance: ANON.appearance,
      })
    )
    expect(readCachedShell()?.user.id).toBe('anon-1')
  })

  it('rejects a non-boolean flag', () => {
    localStorage.setItem(
      SHELL_STORAGE_KEY,
      JSON.stringify({
        user: { ...ANON.user, isAnonymous: 'yes' },
        appearance: ANON.appearance,
      })
    )
    expect(readCachedShell()).toBeNull()
  })

  it('keeps isAnonymous from /api/user/me and never hands a guest account settings over', async () => {
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
    document.cookie = 'anidev_signed_in=1; Path=/'
    const listener = vi.fn()
    document.addEventListener(ACCOUNT_LOADED_EVENT, listener)
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              data: { ...ANON, account: { userId: 'anon-1', settings: {} } },
            })
          )
      )
    )
    const shell = await loadClientShell({ force: true })
    expect(shell?.user.isAnonymous).toBe(true)
    expect(listener).not.toHaveBeenCalled()
    document.removeEventListener(ACCOUNT_LOADED_EVENT, listener)
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
    document.cookie = 'anidev_signed_in=; Path=/; Max-Age=0'
  })
})

describe('anonymous shell is a visitor in the UI', () => {
  const slot = () =>
    (document.body.innerHTML =
      '<div data-auth-slot></div><div data-player-dock data-signed-in="true"></div>')

  it('renders the visitor menu with no sign out', () => {
    slot()
    syncHeaderAuth(document, ANON.user)
    expect(document.querySelector('details[data-account-guest]')).not.toBeNull()
    expect(document.querySelector('[data-sign-out]')).toBeNull()
  })

  it('still renders the account menu with sign out for a real user', () => {
    slot()
    syncHeaderAuth(document, REAL.user)
    expect(document.querySelector('details[data-account-guest]')).toBeNull()
    expect(document.querySelector('[data-sign-out]')).not.toBeNull()
  })

  it('boot: the dock is not signed in and the header is the visitor one', () => {
    slot()
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(ANON))
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {}))
    )
    initClientShell()
    expect(
      document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('false')
    expect(document.querySelector('details[data-account-guest]')).not.toBeNull()
  })
})
