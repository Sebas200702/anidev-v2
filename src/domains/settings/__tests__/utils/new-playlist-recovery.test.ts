// @vitest-environment happy-dom
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { resetEnsureSession } from '@utils/ensure-session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlaylist } from '@settings/utils/new-playlist'

const realShell = () =>
  JSON.stringify({
    user: {
      id: 'real-1',
      name: 'A',
      email: 'a@b.c',
      avatar: null,
      canVerifyEmail: false,
    },
    appearance: { themeCss: '', themeMode: 'dark' },
  })

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

/** Stubs `POST /api/auth/anonymous` (the recovery's session creation). */
const stubCreation = () => {
  const creation = vi.fn(async () =>
    json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
  )
  vi.stubGlobal('fetch', creation)
  return creation
}

beforeEach(() => {
  installMemoryStorage()
  clearCachedShell()
  resetEnsureSession()
})
afterEach(() => vi.unstubAllGlobals())

describe('new playlist write recovery', () => {
  const created = () => json({ data: { id: 7 } }, 201)

  it('recovers the session once and retries on a 401 with a stale guest shell', async () => {
    storeAnonymousShell('anon-stale')
    const creation = stubCreation()
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValue(created())
    expect(
      await createPlaylist('A', { fetcher, read: () => 'private' })
    ).toEqual({
      ok: true,
      id: 7,
    })
    expect(creation).toHaveBeenCalledTimes(1)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('does not retry a real user 401', async () => {
    localStorage.setItem('anidev:shell:v1', realShell())
    const creation = stubCreation()
    const fetcher = vi.fn(async () => json({}, 401))
    const result = await createPlaylist('A', { fetcher, read: () => 'private' })
    expect(result.ok).toBe(false)
    expect(creation).not.toHaveBeenCalled()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
