// @vitest-environment happy-dom
import { storeAnonymousShell } from '@utils/client-session/storage'
import { describe, expect, it, vi } from 'vitest'
import {
  json,
  realShell,
  resetRecoveryEachTest,
  stubCreation,
} from '@player/__tests__/helpers/progress-recovery'
import { createProgressTracker } from '@player/engines/episode/progress'

resetRecoveryEachTest()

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
