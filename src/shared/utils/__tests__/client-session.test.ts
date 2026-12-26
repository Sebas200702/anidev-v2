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
import {
  hasConfirmedAnonymous,
  hasSessionHintCookie,
  readCachedAppearance,
  SESSION_HINT_COOKIE,
} from '@utils/client-session/storage'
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

const createMediaController = (initialMatches = false) => {
  let matches = initialMatches
  const listeners = new Set<() => void>()
  const mql = {
    get matches() {
      return matches
    },
    addEventListener: (_event: string, cb: () => void) => {
      listeners.add(cb)
    },
    removeEventListener: (_event: string, cb: () => void) => {
      listeners.delete(cb)
    },
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mql)
  )
  return {
    setMatches: (next: boolean) => {
      matches = next
    },
    triggerChange: () => {
      for (const cb of listeners) cb()
    },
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

const setSessionHintCookie = () => {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
  document.cookie = `${SESSION_HINT_COOKIE}=1; Path=/`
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
    expect(readCachedAppearance()).toBeNull()

    localStorage.setItem(SHELL_STORAGE_KEY, '{not-json')
    expect(readCachedShell()).toBeNull()

    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify({ user: {} }))
    expect(readCachedShell()).toBeNull()
  })

  it('reads a valid cached shell from localStorage', () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    expect(readCachedShell()).toEqual(SAMPLE_SHELL)
    expect(readCachedAppearance()).toEqual(SAMPLE_SHELL.appearance)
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

  it('clears memory, localStorage, cookie, #user-theme, and dataset.themeMode', () => {
    setSessionHintCookie()
    expect(hasSessionHintCookie()).toBe(true)

    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    applyThemeToDocument(document, SAMPLE_SHELL.appearance)
    expect(document.getElementById('user-theme')).not.toBeNull()
    expect(document.documentElement.dataset.themeMode).toBe('light')

    clearCachedShell()

    expect(hasSessionHintCookie()).toBe(false)
    expect(readCachedShell()).toBeNull()
    expect(localStorage.getItem(SHELL_STORAGE_KEY)).toBeNull()
    expect(document.getElementById('user-theme')).toBeNull()
    expect(document.documentElement.dataset.themeMode).toBeUndefined()
  })
})

describe('loadClientShell', () => {
  it('skips /api/user/me when anonymous, then fetches once anidev_signed_in cookie appears', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: SAMPLE_SHELL }))
    vi.stubGlobal('fetch', fetchMock)

    const initial = await loadClientShell()
    expect(initial).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(hasConfirmedAnonymous()).toBe(true)

    setSessionHintCookie()
    expect(hasConfirmedAnonymous()).toBe(false)

    const reconciled = await loadClientShell()
    expect(reconciled).toEqual(SAMPLE_SHELL)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('fetches /api/user/me when session hint cookie is set and deduplicates concurrent calls', async () => {
    setSessionHintCookie()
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
    setSessionHintCookie()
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

  it('falls back to cached shell on network errors, non-OK responses, or invalid payloads', async () => {
    localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(SAMPLE_SHELL))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(await loadClientShell()).toEqual(SAMPLE_SHELL)

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 500)))
    expect(await loadClientShell({ force: true })).toEqual(SAMPLE_SHELL)

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse('bad')))
    expect(await loadClientShell({ force: true })).toEqual(SAMPLE_SHELL)

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ data: { bad: true } }))
    )
    expect(await loadClientShell({ force: true })).toEqual(SAMPLE_SHELL)
  })
})

describe('applyThemeToDocument and applyTitleLogos', () => {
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

  it('creates, updates, preserves, and removes #user-theme', () => {
    applyThemeToDocument(document, SAMPLE_SHELL.appearance)
    const style = document.getElementById('user-theme')
    expect(style?.textContent).toBe(SAMPLE_SHELL.appearance.themeCss)

    // Same CSS is a no-op
    applyThemeToDocument(document, SAMPLE_SHELL.appearance)
    expect(document.getElementById('user-theme')).toBe(style)

    // Updated CSS replaces textContent in place
    applyThemeToDocument(document, {
      themeCss: ':root:root{color-scheme:dark}',
      themeMode: 'dark',
    })
    expect(document.getElementById('user-theme')?.textContent).toBe(
      ':root:root{color-scheme:dark}'
    )
    expect(document.documentElement.dataset.themeMode).toBe('dark')

    // Empty CSS removes the style element
    applyThemeToDocument(document, { themeCss: '', themeMode: 'dark' })
    expect(document.getElementById('user-theme')).toBeNull()
  })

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
    createMediaController(true)
    applyTitleLogos(document, 'system')
    expect(img.getAttribute('src')).toBe('/light.png')

    createMediaController(false)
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
      '/preferences/profile',
      '/preferences/theme',
      '/preferences',
      '/party',
      '/onboarding/verify-email?callbackURL=%2Fanime%2Fcowboy-bebop%3Ftab%3Depisodes',
    ])
    expect(menu?.querySelector('[data-sign-out]')).not.toBeNull()
    expect(menu?.querySelector('[data-sign-out-label]')?.textContent).toBe(
      'Sign out'
    )
  })

  it('handles missing avatar, canVerifyEmail: false, open preservation, and safe URL checks', () => {
    // No slot is a no-op
    syncHeaderAuth(document, SAMPLE_SHELL.user)

    document.body.innerHTML = '<div data-auth-slot></div>'

    // Null avatar -> initials, canVerifyEmail: false -> 4 links
    syncHeaderAuth(document, { ...SAMPLE_SHELL.user, avatar: null })
    const initialMenu = document.querySelector<HTMLDetailsElement>(
      'details[data-account-menu]'
    )
    expect(initialMenu?.querySelectorAll('a')).toHaveLength(4)
    expect(initialMenu?.querySelector('summary')?.textContent).toBe('HS')

    // Re-syncing identical user is a no-op (keeps exact node)
    syncHeaderAuth(document, { ...SAMPLE_SHELL.user, avatar: null })
    expect(document.querySelector('details[data-account-menu]')).toBe(
      initialMenu
    )

    // Opening menu is preserved when user updates to relative avatar
    if (initialMenu) initialMenu.open = true
    syncHeaderAuth(document, {
      ...SAMPLE_SHELL.user,
      avatar: '/media/avatar.webp',
    })
    const updatedMenu = document.querySelector<HTMLDetailsElement>(
      'details[data-account-menu]'
    )
    expect(updatedMenu?.open).toBe(true)
    expect(updatedMenu?.querySelector('img')?.getAttribute('src')).toBe(
      '/media/avatar.webp'
    )

    // Protocol-relative and malformed URLs fall back to initials
    syncHeaderAuth(document, {
      ...SAMPLE_SHELL.user,
      avatar: '//evil.example/a.png',
    })
    expect(document.querySelector('[data-account-menu] img')).toBeNull()

    syncHeaderAuth(document, {
      ...SAMPLE_SHELL.user,
      avatar: 'not a valid url',
    })
    expect(document.querySelector('[data-account-menu] img')).toBeNull()
  })

  it('shows the local profile menu for visitors and swaps it on sign-in', () => {
    document.body.innerHTML =
      '<div data-auth-slot><a id="existing" href="/login">Sign in</a></div>'
    syncHeaderAuth(document, null, '/search?q=eva')
    const guest = document.querySelector<HTMLDetailsElement>(
      'details[data-account-menu][data-account-guest]'
    )
    expect(guest).not.toBeNull()
    expect(document.getElementById('existing')).toBeNull()
    expect(document.querySelectorAll('[data-auth-slot] > *')).toHaveLength(1)
    expect(guest?.textContent).toContain('Guest')
    expect(guest?.textContent).toContain('Saved on this device')
    expect(guest?.querySelector('[data-sign-out]')).toBeNull()
    expect(
      [...(guest?.querySelectorAll('a') ?? [])].map((a) =>
        a.getAttribute('href')
      )
    ).toEqual([
      '/preferences/profile',
      '/preferences/theme',
      '/preferences',
      '/party',
      '/login?callbackURL=%2Fsearch%3Fq%3Deva',
      '/register?callbackURL=%2Fsearch%3Fq%3Deva',
    ])

    // Same input keeps the node.
    syncHeaderAuth(document, null, '/search?q=eva')
    expect(document.querySelector('details[data-account-menu]')).toBe(guest)

    syncHeaderAuth(document, SAMPLE_SHELL.user, '/search?q=eva')
    const account = document.querySelector('details[data-account-menu]')
    expect(account?.hasAttribute('data-account-guest')).toBe(false)
    expect(account?.querySelector('[data-sign-out]')).not.toBeNull()
    expect(document.querySelectorAll('[data-auth-slot] > *')).toHaveLength(1)

    syncHeaderAuth(document, null, '/search?q=eva')
    expect(document.querySelector('details[data-account-guest]')).not.toBeNull()
  })

  it('uses the name and avatar saved on this device', () => {
    localStorage.setItem(
      'anidev:settings',
      JSON.stringify({
        profile: { name: 'Hana', avatar: { src: '/media/h.webp', key: 'k' } },
      })
    )
    document.body.innerHTML = '<div data-auth-slot></div>'
    syncHeaderAuth(document, null, '/')
    const menu = document.querySelector('details[data-account-guest]')
    expect(menu?.textContent).toContain('Hana')
    expect(menu?.querySelector('img')?.getAttribute('src')).toBe(
      '/media/h.webp'
    )
    expect(
      [...(menu?.querySelectorAll('a') ?? [])]
        .slice(4)
        .map((a) => a.getAttribute('href'))
    ).toEqual(['/login', '/register'])
    localStorage.clear()
  })

  it('syncs data-signed-in on [data-player-dock] and no-ops when absent', () => {
    syncPlayerDock(document, true)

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
  it('applies cached shell, handles view transitions, page-load, and OS scheme changes', async () => {
    const media = createMediaController(false)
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
    // Idempotent second call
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

    // astro:before-swap without newDocument is a no-op
    document.dispatchEvent(new Event('astro:before-swap'))

    // Preserves shell into incoming document on astro:before-swap with `to`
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
      expect(
        document.querySelector(
          'details[data-account-menu]:not([data-account-guest])'
        )
      ).toBeNull()
    })
    expect(document.getElementById('user-theme')).toBeNull()
    expect(
      document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('false')
    expect(
      document.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/dark.png')

    // astro:page-load when confirmed anonymous keeps page anonymous
    document.body.innerHTML = `
      <div data-auth-slot><details data-account-menu></details></div>
      <div data-player-dock data-signed-in="true"></div>
      <img data-title-logo src="/light.png" data-dark-src="/dark.png" data-light-src="/light.png" />
    `
    document.dispatchEvent(new Event('astro:page-load'))
    expect(
      document.querySelector(
        'details[data-account-menu]:not([data-account-guest])'
      )
    ).toBeNull()
    expect(
      document.querySelector<HTMLElement>('[data-player-dock]')?.dataset
        .signedIn
    ).toBe('false')

    // astro:before-swap & astro:page-load with appearance-only cache (no full shell)
    clearCachedShell()
    updateCachedAppearance({
      themeCss: ':root:root{color-scheme:light}',
      themeMode: 'system',
    })
    const appearanceDoc = document.implementation.createHTMLDocument('theme')
    appearanceDoc.body.innerHTML =
      '<img data-title-logo src="/dark.png" data-dark-src="/dark.png" data-light-src="/light.png" />'
    const swapAppearance = new Event('astro:before-swap') as Event & {
      newDocument: Document
    }
    swapAppearance.newDocument = appearanceDoc
    document.dispatchEvent(swapAppearance)
    expect(appearanceDoc.getElementById('user-theme')?.textContent).toBe(
      ':root:root{color-scheme:light}'
    )

    // astro:page-load applies appearance-only cache when not confirmed anonymous
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    setSessionHintCookie()
    document.body.innerHTML =
      '<img data-title-logo src="/dark.png" data-dark-src="/dark.png" data-light-src="/light.png" />'
    document.dispatchEvent(new Event('astro:page-load'))
    expect(document.getElementById('user-theme')?.textContent).toBe(
      ':root:root{color-scheme:light}'
    )

    // matchMedia change swaps title logos when themeMode === 'system'
    media.setMatches(true)
    media.triggerChange()
    expect(
      document.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/light.png')

    // matchMedia change does NOT swap when themeMode === 'dark'
    updateCachedAppearance({
      themeCss: ':root:root{color-scheme:dark}',
      themeMode: 'dark',
    })
    media.setMatches(false)
    media.triggerChange()
    expect(
      document.querySelector('[data-title-logo]')?.getAttribute('src')
    ).toBe('/light.png')

    // astro:page-load reconciles fresh shell from server when signed in
    clearCachedShell()
    setSessionHintCookie()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ data: SAMPLE_SHELL }))
    )
    document.body.innerHTML = `
      <div data-auth-slot><a href="/login">Sign in</a></div>
      <div data-player-dock data-signed-in="false"></div>
    `
    document.dispatchEvent(new Event('astro:page-load'))
    await vi.waitFor(() => {
      expect(
        document.querySelector('details[data-account-menu]')
      ).not.toBeNull()
    })

    // astro:page-load with cached shell hydrates synchronously
    document.body.innerHTML = `
      <div data-auth-slot><a href="/login">Sign in</a></div>
      <div data-player-dock data-signed-in="false"></div>
    `
    document.dispatchEvent(new Event('astro:page-load'))
    expect(document.querySelector('details[data-account-menu]')).not.toBeNull()
  })
})
