// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const uploadGuestProgress = vi.fn(async (_userId: string) => undefined)
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell, readCachedShell } from '@utils/client-session'
import {
  ensureSession,
  onAnonymousSessionCreated,
  resetEnsureSession,
} from '@utils/ensure-session'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const created = () =>
  json({ data: { user: { id: 'anon-1', isAnonymous: true } } })

describe('ensureSession', () => {
  beforeEach(() => {
    installMemoryStorage()
    clearCachedShell()
    resetEnsureSession()
    uploadGuestProgress.mockClear()
    onAnonymousSessionCreated(uploadGuestProgress)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves without a request when the cached shell already has a user', async () => {
    localStorage.setItem(
      'anidev:shell:v1',
      JSON.stringify({
        user: {
          id: 'u1',
          name: 'A',
          email: 'a@b.c',
          avatar: null,
          canVerifyEmail: false,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
      })
    )
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect(await ensureSession()).toBe(true)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('creates the anonymous user once, caches it as anonymous and uploads the guest data', async () => {
    const fetcher = vi.fn(async () => created())
    vi.stubGlobal('fetch', fetcher)
    expect(await ensureSession()).toBe(true)
    expect(fetcher).toHaveBeenCalledWith(
      '/api/auth/anonymous',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' })
    )
    expect(readCachedShell()?.user).toMatchObject({
      id: 'anon-1',
      isAnonymous: true,
    })
    expect(uploadGuestProgress).toHaveBeenCalledTimes(1)
    expect(uploadGuestProgress).toHaveBeenCalledWith('anon-1')
  })

  it('is single-flight: concurrent callers share one request', async () => {
    const fetcher = vi.fn(async () => created())
    vi.stubGlobal('fetch', fetcher)
    const results = await Promise.all([
      ensureSession(),
      ensureSession(),
      ensureSession(),
    ])
    expect(results).toEqual([true, true, true])
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(uploadGuestProgress).toHaveBeenCalledTimes(1)
  })

  it.each([403, 429])(
    'fails soft on %s and does not retry in a loop',
    async (status) => {
      const fetcher = vi.fn(async () => json({ error: 'no' }, status))
      vi.stubGlobal('fetch', fetcher)
      expect(await ensureSession()).toBe(false)
      expect(await ensureSession()).toBe(false)
      expect(fetcher).toHaveBeenCalledTimes(1)
      expect(readCachedShell()).toBeNull()
      expect(uploadGuestProgress).not.toHaveBeenCalled()
    }
  )

  it('fails soft on a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline')))
    )
    expect(await ensureSession()).toBe(false)
  })

  it('retries the upload for a cached anonymous user without creating another', async () => {
    localStorage.setItem(
      'anidev:shell:v1',
      JSON.stringify({
        user: {
          id: 'anon-9',
          name: 'Guest',
          email: '',
          avatar: null,
          canVerifyEmail: false,
          isAnonymous: true,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
      })
    )
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect(await ensureSession()).toBe(true)
    expect(fetcher).not.toHaveBeenCalled()
    expect(uploadGuestProgress).toHaveBeenCalledWith('anon-9')
  })

  it('adopts a real session the server already had instead of caching a guest', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        json({ data: { user: { id: 'real-1', isAnonymous: false } } })
      )
      .mockResolvedValueOnce(
        json({
          data: {
            user: {
              id: 'real-1',
              name: 'R',
              email: 'r@x.y',
              avatar: null,
              canVerifyEmail: false,
            },
            appearance: { themeCss: '', themeMode: 'dark' },
          },
        })
      )
    vi.stubGlobal('fetch', fetcher)
    expect(await ensureSession()).toBe(true)
    expect(readCachedShell()?.user.id).toBe('real-1')
    expect(readCachedShell()?.user.isAnonymous).toBeUndefined()
    expect(uploadGuestProgress).not.toHaveBeenCalled()
  })
})

describe('onAnonymousSessionCreated', () => {
  beforeEach(() => {
    installMemoryStorage()
    clearCachedShell()
    resetEnsureSession()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('a throwing listener never breaks the session and the disposer unregisters', async () => {
    const bad = vi.fn(() => {
      throw new Error('boom')
    })
    const good = vi.fn()
    onAnonymousSessionCreated(bad)
    const dispose = onAnonymousSessionCreated(good)
    dispose()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => created())
    )
    expect(await ensureSession()).toBe(true)
    expect(bad).toHaveBeenCalledWith('anon-1')
    expect(good).not.toHaveBeenCalled()
  })
})
