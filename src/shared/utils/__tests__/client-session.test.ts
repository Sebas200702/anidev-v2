// @vitest-environment happy-dom
import {
  applyTitleLogos,
  type ClientShellData,
  clearCachedShell,
  initClientShell,
  invalidateCachedShell,
  loadClientShell,
  readCachedShell,
  SHELL_STORAGE_KEY,
  updateCachedAppearance,
} from '@utils/client-session'
import { syncHeaderAuth, syncPlayerDock } from '@utils/client-session/header'
import { readCachedAppearance } from '@utils/client-session/storage'
import { applyThemeToDocument } from '@utils/client-session/theme'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const SAMPLE_SHELL: ClientShellData = {
  user: {
    id: 'user-1',
    name: 'Hana Sato',
    email: 'hana@example.com',
    avatar: 'https://cdn.example.com/hana.webp',
    canVerifyEmail: false,
  },
  appearance: {
    themeCss: ':root:root{color-scheme:light;--color-surface:#fff}',
    themeMode: 'light',
  },
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const stubMatchMedia = (matches: boolean) => {
  const listeners = new Set<() => void>()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches,
      addEventListener: (_event: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_event: string, cb: () => void) =>
        listeners.delete(cb),
    }))
  )
  return () => {
    for (const cb of listeners) cb()
  }
}

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key)
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
  }
}

beforeEach(() => {
  const storage = createMemoryStorage()
  vi.stubGlobal('localStorage', storage)
  Object.defineProperty(window, 'localStorage', {
    value: storage,
    configurable: true,
  })
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  delete document.documentElement.dataset.themeMode
  clearCachedShell()
})

afterEach(() => {
  clearCachedShell()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('client-session storage', () => {
  it('returns null when storage is empty or malformed', () => {
    expect(readCachedShell()).toBeNull()

    localStorage.setItem(SHELL_STORAGE_KEY, '{not-json')
    expect(readCachedShell()).toBeNull()

    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify({ user: {} }))
    expect(readCachedShell()).toBeNull()
  })

  it('reads a valid cached shell from localStorage', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    expect(readCachedShell()).toEqual(SAMPLE_SHELL)
  })

  it('updates cached appearance when a shell is cached or when empty', () => {
    const nextAppearance = {
      themeCss: ':root:root{color-scheme:dark;--color-surface:#111}',
      themeMode: 'dark' as const,
    }

    updateCachedAppearance(nextAppearance)
    expect(readCachedShell()).toBeNull()
    expect(readCachedAppearance()).toEqual(nextAppearance)
    expect(JSON.parse(localStorage.getItem(SHELL_STORAGE_KEY) ?? '{}')).toEqual(
      { appearance: nextAppearance }
    )

    clearCachedShell()
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    updateCachedAppearance(nextAppearance)
    expect(readCachedShell()?.appearance).toEqual(nextAppearance)
    expect(readCachedShell()?.user).toEqual(SAMPLE_SHELL.user)
  })

  it('clears memory, localStorage, #user-theme, and dataset.themeMode', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    applyThemeToDocument(document, SAMPLE_SHELL.appearance)
    expect(document.getElementById('user-theme')).not.toBeNull()
    expect(document.documentElement.dataset.themeMode).toBe('light')

    clearCachedShell()

    expect(readCachedShell()).toBeNull()
    expect(localStorage.getItem(SHELL_STORAGE_KEY)).toBeNull()
    expect(document.getElementById('user-theme')).toBeNull()
    expect(document.documentElement.dataset.themeMode).toBeUndefined()
  })
})

describe('loadClientShell', () => {
  it('deduplicates concurrent calls (single-flight) and caches for the tab', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: SAMPLE_SHELL }))
    vi.stubGlobal('fetch', fetchMock)

    const [first, second] = await Promise.all([
      loadClientShell(),
      loadClientShell(),
    ])
    expect(first).toEqual(SAMPLE_SHELL)
    expect(second).toEqual(SAMPLE_SHELL)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/user/me', {
      credentials: 'same-origin',
    })

    const third = await loadClientShell()
    expect(third).toEqual(SAMPLE_SHELL)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(
      JSON.parse(localStorage.getItem(SHELL_STORAGE_KEY) ?? 'null')
    ).toEqual(SAMPLE_SHELL)
  })

  it('clears localStorage when /api/user/me returns 200 with data: null', async () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    expect(readCachedShell()).toEqual(SAMPLE_SHELL)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ data: null }))
    )

    const result = await loadClientShell()
    expect(result).toBeNull()
    expect(readCachedShell()).toBeNull()
    expect(localStorage.getItem(SHELL_STORAGE_KEY)).toBeNull()
  })

  it('refetches after invalidateCachedShell() or with force: true', async () => {
    const updated: ClientShellData = {
      ...SAMPLE_SHELL,
      user: { ...SAMPLE_SHELL.user, name: 'Yuki' },
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: SAMPLE_SHELL }))
      .mockResolvedValueOnce(jsonResponse({ data: updated }))
      .mockResolvedValueOnce(jsonResponse({ data: updated }))
    vi.stubGlobal('fetch', fetchMock)

    await loadClientShell()
    invalidateCachedShell()
    const afterInvalidate = await loadClientShell()
    expect(afterInvalidate?.user.name).toBe('Yuki')
    expect(fetchMock).toHaveBeenCalledTimes(2)

    await loadClientShell({ force: true })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('swallows network errors and falls back to cached shell', async () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    const result = await loadClientShell()
    expect(result).toEqual(SAMPLE_SHELL)
  })
})

describe('applyTitleLogos', () => {
  const mountLogo = () => {
    document.body.innerHTML = `
      <img
        data-title-logo
        src="/dark.png"
        srcset="/dark-1x.png 1x, /dark-2x.png 2x"
        data-dark-src="/dark.png"
        data-dark-srcset="/dark-1x.png 1x, /dark-2x.png 2x"
        data-light-src="/light.png"
        data-light-srcset="/light-1x.png 1x, /light-2x.png 2x"
      />
    `
    return document.querySelector<HTMLImageElement>(
      '[data-title-logo]'
    ) as HTMLImageElement
  }

  it('swaps to light src/srcset for light mode and reverts for dark mode', () => {
    const img = mountLogo()
    applyTitleLogos(document, 'light')
    expect(img.getAttribute('src')).toBe('/light.png')
    expect(img.getAttribute('srcset')).toBe(
      '/light-1x.png 1x, /light-2x.png 2x'
    )

    applyTitleLogos(document, 'dark')
    expect(img.getAttribute('src')).toBe('/dark.png')
    expect(img.getAttribute('srcset')).toBe('/dark-1x.png 1x, /dark-2x.png 2x')
  })

  it('respects prefers-color-scheme in system mode', () => {
    const img = mountLogo()
    stubMatchMedia(true)
    applyTitleLogos(document, 'system')
    expect(img.getAttribute('src')).toBe('/light.png')

    stubMatchMedia(false)
    applyTitleLogos(document, 'system')
    expect(img.getAttribute('src')).toBe('/dark.png')
  })
})

describe('syncHeaderAuth and syncPlayerDock', () => {
  it('renders account menu safely without XSS and validates avatar URLs', () => {
    document.body.innerHTML = `
      <header>
        <div data-auth-slot class="contents">
          <a href="/login">Sign in</a>
        </div>
      </header>
    `
    const xssPayload = '<img src=x onerror=alert(1)>'
    syncHeaderAuth(
      document,
      {
        id: 'u-xss',
        name: xssPayload,
        email: '<script>evil()</script>@example.com',
        avatar: 'javascript:alert(1)',
        canVerifyEmail: true,
      },
      '/anime/cowboy-bebop?tab=episodes'
    )

    const menu = document.querySelector<HTMLDetailsElement>(
      'details[data-account-menu]'
    )
    expect(menu).not.toBeNull()
    expect(menu?.querySelectorAll('img')).toHaveLength(0)
    expect(menu?.querySelectorAll('script')).toHaveLength(0)
    expect(menu?.textContent).toContain(xssPayload)
    expect(menu?.textContent).toContain('<script>evil()</script>@example.com')

    const hrefs = [...(menu?.querySelectorAll('a') ?? [])].map((a) =>
      a.getAttribute('href')
    )
    expect(hrefs).toEqual([
      '/onboarding/profile?callbackURL=%2Fanime%2Fcowboy-bebop%3Ftab%3Depisodes',
      '/onboarding/theme?callbackURL=%2Fanime%2Fcowboy-bebop%3Ftab%3Depisodes',
      '/onboarding/verify-email?callbackURL=%2Fanime%2Fcowboy-bebop%3Ftab%3Depisodes',
    ])
    expect(menu?.querySelector('[data-sign-out]')).not.toBeNull()
    expect(menu?.querySelector('[data-sign-out-label]')?.textContent).toBe(
      'Sign out'
    )
  })

  it('accepts safe relative and https avatar URLs and rejects protocol-relative URLs', () => {
    document.body.innerHTML = '<div data-auth-slot></div>'

    syncHeaderAuth(document, {
      ...SAMPLE_SHELL.user,
      avatar: '/media/avatar.webp',
    })
    expect(
      document.querySelector('[data-account-menu] img')?.getAttribute('src')
    ).toBe('/media/avatar.webp')

    syncHeaderAuth(document, {
      ...SAMPLE_SHELL.user,
      avatar: '//evil.example/a.png',
    })
    expect(document.querySelector('[data-account-menu] img')).toBeNull()
    expect(
      document.querySelector('[data-account-menu] summary')?.textContent
    ).toBe('HS')
  })

  it('reverts account menu back to Sign in link when signed out', () => {
    document.body.innerHTML = '<div data-auth-slot></div>'
    syncHeaderAuth(document, SAMPLE_SHELL.user, '/search?q=eva')
    expect(document.querySelector('details[data-account-menu]')).not.toBeNull()

    syncHeaderAuth(document, null, '/search?q=eva')
    expect(document.querySelector('details[data-account-menu]')).toBeNull()
    const link = document.querySelector<HTMLAnchorElement>('[data-auth-slot] a')
    expect(link?.getAttribute('href')).toBe(
      '/login?callbackURL=%2Fsearch%3Fq%3Deva'
    )
    expect(link?.textContent).toContain('Sign in')
  })

  it('syncs data-signed-in on [data-player-dock]', () => {
    document.body.innerHTML =
      '<div data-player-dock data-signed-in="false"></div>'
    const dock = document.querySelector<HTMLElement>(
      '[data-player-dock]'
    ) as HTMLElement

    syncPlayerDock(document, true)
    expect(dock.dataset.signedIn).toBe('true')

    syncPlayerDock(document, false)
    expect(dock.dataset.signedIn).toBe('false')
  })
})

describe('initClientShell', () => {
  it('applies cached shell, injects into astro:before-swap, and reconciles expiry', async () => {
    stubMatchMedia(false)
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    document.body.innerHTML = `
      <div data-auth-slot><a href="/login">Sign in</a></div>
      <div data-player-dock data-signed-in="false"></div>
      <img data-title-logo src="/dark.png" data-dark-src="/dark.png" data-light-src="/light.png" />
    `

    let resolveFetch!: (value: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve
          })
      )
    )

    initClientShell()

    // Immediately hydrated from localStorage before /api/user/me resolves
    expect(document.getElementById('user-theme')?.textContent).toBe(
      SAMPLE_SHELL.appearance.themeCss
    )
    expect(document.documentElement.dataset.themeMode).toBe('light')
    expect(document.querySelector('details[data-account-menu]')).not.toBeNull()
    expect(
      document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('true')
    expect(
      document.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/light.png')

    // Preserves shell into incoming document on astro:before-swap
    const incoming = document.implementation.createHTMLDocument('next')
    incoming.body.innerHTML = `
      <div data-auth-slot><a href="/login">Sign in</a></div>
      <div data-player-dock data-signed-in="false"></div>
      <img data-title-logo src="/dark.png" data-dark-src="/dark.png" data-light-src="/light.png" />
    `
    const swapEvent = new Event('astro:before-swap') as Event & {
      newDocument: Document
      to: URL
    }
    swapEvent.newDocument = incoming
    swapEvent.to = new URL('https://anidev.app/anime/1')
    document.dispatchEvent(swapEvent)

    expect(incoming.getElementById('user-theme')?.textContent).toBe(
      SAMPLE_SHELL.appearance.themeCss
    )
    expect(incoming.documentElement.dataset.themeMode).toBe('light')
    expect(incoming.querySelector('details[data-account-menu]')).not.toBeNull()
    expect(
      incoming.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('true')
    expect(
      incoming.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/light.png')

    // Reverts to anonymous when /api/user/me returns { data: null }
    resolveFetch(jsonResponse({ data: null }))
    await vi.waitFor(() => {
      expect(document.querySelector('details[data-account-menu]')).toBeNull()
    })
    expect(document.getElementById('user-theme')).toBeNull()
    expect(
      document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('false')
    expect(
      document.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/dark.png')
  })
})
