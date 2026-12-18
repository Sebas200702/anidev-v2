// @vitest-environment happy-dom
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { resetEnsureSession } from '@utils/ensure-session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createProgressTracker } from '@player/engines/episode/progress'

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

describe('episode progress write recovery', () => {
  const tracker = (fetchImpl: () => Promise<Response>) =>
    createProgressTracker({
      malId: 1,
      episodeId: 2,
      episodeNumber: 3,
      fetchImpl,
      readSettings: () => ({}),
    })

  it('recovers the session once and retries on a 401 with a stale guest shell', async () => {
    storeAnonymousShell('anon-stale')
    const creation = stubCreation()
    const write = vi
      .fn()
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValue(json({}, 200))
    await tracker(write).onPause(10, 100)
    expect(creation).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledTimes(2)
  })

  it('does not retry a real user 401', async () => {
    localStorage.setItem('anidev:shell:v1', realShell())
    const creation = stubCreation()
    const write = vi.fn(async () => json({}, 401))
    await tracker(write).onPause(10, 100)
    expect(creation).not.toHaveBeenCalled()
    expect(write).toHaveBeenCalledTimes(1)
  })
})
