// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
const fetchMock = vi.fn()
const user = {
  id: 'u1',
  name: 'Ann',
  email: 'a@x.io',
  avatar: null,
  canVerifyEmail: true,
}
const appearance = { themeCss: ':root{}', themeMode: 'dark' }
const shell = { user, appearance }
const answer = (body: unknown, ok = true) =>
  fetchMock.mockResolvedValue({ ok, json: async () => body })

const load = () => import('@shared/utils/client-session/storage')
const setHint = (on: boolean) => {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
  document.cookie = on
    ? 'anidev_signed_in=1; Path=/'
    : 'anidev_signed_in=; Path=/; Max-Age=0'
}

beforeEach(() => {
  vi.resetModules()
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  setHint(false)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.head.innerHTML = ''
})

describe('readCachedShell', () => {
  it('reads a valid stored shell and memoises it', async () => {
    store.set('anidev:shell:v1', JSON.stringify(shell))
    const mod = await load()
    expect(mod.readCachedShell()).toEqual(shell)
    store.clear()
    expect(mod.readCachedShell()).toEqual(shell)
  })

  it.each([
    ['malformed JSON', '{nope'],
    ['an invalid user', JSON.stringify({ user: { id: 1 }, appearance })],
    [
      'an invalid mode',
      JSON.stringify({ user, appearance: { themeCss: '', themeMode: 'x' } }),
    ],
  ])('returns null for %s', async (_n, raw) => {
    store.set('anidev:shell:v1', raw)
    const mod = await load()
    expect(mod.readCachedShell()).toBeNull()
  })
})

describe('appearance cache', () => {
  it('keeps an appearance saved without a shell', async () => {
    const mod = await load()
    expect(mod.readCachedAppearance()).toBeNull()
    mod.updateCachedAppearance({ themeCss: 'a', themeMode: 'light' })
    expect(mod.readCachedAppearance()).toEqual({
      themeCss: 'a',
      themeMode: 'light',
    })
    expect(JSON.parse(store.get('anidev:shell:v1') ?? '')).toEqual({
      appearance: { themeCss: 'a', themeMode: 'light' },
    })
  })

  it('reads a stored appearance of a later page', async () => {
    store.set(
      'anidev:shell:v1',
      JSON.stringify({ appearance: { themeCss: 'b', themeMode: 'hour' } })
    )
    const mod = await load()
    expect(mod.readCachedAppearance()).toEqual({
      themeCss: 'b',
      themeMode: 'hour',
    })
    store.clear()
    expect(mod.readCachedAppearance()).toEqual({
      themeCss: 'b',
      themeMode: 'hour',
    })
  })

  it('updates the appearance of a cached shell', async () => {
    store.set('anidev:shell:v1', JSON.stringify(shell))
    const mod = await load()
    mod.updateCachedAppearance({ themeCss: 'c', themeMode: 'system' })
    expect(mod.readCachedAppearance()?.themeCss).toBe('c')
    expect(JSON.parse(store.get('anidev:shell:v1') ?? '').user.id).toBe('u1')
  })
})

describe('session hint', () => {
  it('reads the hint cookie', async () => {
    const mod = await load()
    expect(mod.hasSessionHintCookie()).toBe(false)
    setHint(true)
    expect(mod.hasSessionHintCookie()).toBe(true)
  })
})

describe('loadClientShell', () => {
  it('skips the request for an anonymous visitor', async () => {
    const mod = await load()
    expect(await mod.loadClientShell()).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mod.hasConfirmedAnonymous()).toBe(true)
  })

  it('loads and stores the shell, handing the account over', async () => {
    setHint(true)
    const account = { userId: 'u1' }
    answer({ data: { ...shell, account } })
    const mod = await load()
    const events: unknown[] = []
    document.addEventListener(mod.ACCOUNT_LOADED_EVENT, (e) =>
      events.push((e as CustomEvent).detail)
    )
    expect(await mod.loadClientShell()).toEqual(shell)
    expect(events).toEqual([account])
    expect(JSON.parse(store.get('anidev:shell:v1') ?? '')).toEqual(shell)
    // A second call answers from memory.
    expect(await mod.loadClientShell()).toEqual(shell)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('shares one request among concurrent callers', async () => {
    setHint(true)
    answer({ data: shell })
    const mod = await load()
    await Promise.all([mod.loadClientShell(), mod.loadClientShell()])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('forgets a signed-out account and clears a stale hint', async () => {
    setHint(true)
    store.set('anidev:shell:v1', JSON.stringify(shell))
    answer({ data: null })
    const mod = await load()
    const events: unknown[] = []
    document.addEventListener(mod.ACCOUNT_LOADED_EVENT, (e) =>
      events.push((e as CustomEvent).detail)
    )
    expect(await mod.loadClientShell()).toBeNull()
    expect(events).toEqual([null])
    expect(store.has('anidev:shell:v1')).toBe(false)
  })

  it.each([
    ['a failed response', () => answer({}, false)],
    ['a body that is not an object', () => answer('x')],
    ['an invalid shell', () => answer({ data: { user: 1 } })],
    ['a network error', () => fetchMock.mockRejectedValue(new Error('x'))],
  ])('falls back to the cached shell on %s', async (_n, arrange) => {
    setHint(true)
    store.set('anidev:shell:v1', JSON.stringify(shell))
    arrange()
    const mod = await load()
    expect(await mod.loadClientShell()).toEqual(shell)
  })

  it('refetches when forced', async () => {
    setHint(true)
    answer({ data: shell })
    const mod = await load()
    await mod.loadClientShell()
    await mod.loadClientShell({ force: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('refetches after invalidation', async () => {
    setHint(true)
    answer({ data: shell })
    const mod = await load()
    await mod.loadClientShell()
    mod.invalidateCachedShell()
    await mod.loadClientShell()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('clearCachedShell', () => {
  it('wipes storage, the theme style and the mode', async () => {
    store.set('anidev:shell:v1', JSON.stringify(shell))
    document.head.innerHTML = '<style id="user-theme"></style>'
    document.documentElement.dataset.themeMode = 'dark'
    const mod = await load()
    mod.readCachedShell()
    mod.clearCachedShell()
    expect(store.has('anidev:shell:v1')).toBe(false)
    expect(document.getElementById('user-theme')).toBeNull()
    expect(document.documentElement.dataset.themeMode).toBeUndefined()
    expect(mod.readCachedShell()).toBeNull()
  })
})
