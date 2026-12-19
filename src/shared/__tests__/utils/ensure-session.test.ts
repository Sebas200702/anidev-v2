// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const uploadGuestProgress = vi.fn(async (_userId: string) => undefined)
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell, readCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import {
  ensureSession,
  onAnonymousSessionCreated,
  resetEnsureSession,
  withSessionRecovery,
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

describe('withSessionRecovery', () => {
  const ok = () => new Response('{}', { status: 200 })
  const unauthorized = () => new Response('{}', { status: 401 })

  beforeEach(() => {
    installMemoryStorage()
    clearCachedShell()
    resetEnsureSession()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns a non-401 response untouched, without a second send', async () => {
    storeAnonymousShell('anon-1')
    const send = vi.fn(async () => ok())
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)

    expect((await withSessionRecovery(send)).status).toBe(200)
    expect(send).toHaveBeenCalledTimes(1)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('drops the stale guest shell on 401, adopts a new session and retries once', async () => {
    storeAnonymousShell('anon-stale')
    const fetcher = vi.fn(async () =>
      json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
    )
    vi.stubGlobal('fetch', fetcher)
    const send = vi
      .fn()
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValue(ok())

    const response = await withSessionRecovery(send)

    expect(response.status).toBe(200)
    expect(send).toHaveBeenCalledTimes(2)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(readCachedShell()?.user.id).toBe('anon-2')
  })

  it('retries only once: a second 401 is returned as is', async () => {
    storeAnonymousShell('anon-stale')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
      )
    )
    const send = vi.fn(async () => unauthorized())

    expect((await withSessionRecovery(send)).status).toBe(401)
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('keeps the shell and does not retry when the cached user is a real account', async () => {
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
    const send = vi.fn(async () => unauthorized())

    expect((await withSessionRecovery(send)).status).toBe(401)
    expect(send).toHaveBeenCalledTimes(1)
    expect(fetcher).not.toHaveBeenCalled()
    expect(readCachedShell()?.user.id).toBe('u1')
  })

  it('is single-flight across concurrent 401s', async () => {
    storeAnonymousShell('anon-stale')
    const fetcher = vi.fn(async () =>
      json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
    )
    vi.stubGlobal('fetch', fetcher)
    let calls = 0
    const send = async () => (calls++ < 3 ? unauthorized() : ok())

    const results = await Promise.all([
      withSessionRecovery(send),
      withSessionRecovery(send),
      withSessionRecovery(send),
    ])

    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(results.map((r) => r.status)).toEqual([200, 200, 200])
  })

  it('respects the failure cooldown: a refused creation returns the 401 without retrying', async () => {
    storeAnonymousShell('anon-stale')
    const fetcher = vi.fn(async () => json({ error: 'no' }, 429))
    vi.stubGlobal('fetch', fetcher)
    const send = vi.fn(async () => unauthorized())

    expect((await withSessionRecovery(send)).status).toBe(401)
    expect(send).toHaveBeenCalledTimes(1)

    storeAnonymousShell('anon-stale-2')
    expect((await withSessionRecovery(send)).status).toBe(401)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
