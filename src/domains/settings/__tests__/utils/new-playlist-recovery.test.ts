// @vitest-environment happy-dom
import { storeAnonymousShell } from '@utils/client-session/storage'
import { describe, expect, it, vi } from 'vitest'
import {
  json,
  realShell,
  resetRecoveryEachTest,
  stubCreation,
} from '@player/__tests__/helpers/progress-recovery'
import { createPlaylist } from '@settings/utils/new-playlist'

resetRecoveryEachTest()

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
