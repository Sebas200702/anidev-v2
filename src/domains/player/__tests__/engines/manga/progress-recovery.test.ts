// @vitest-environment happy-dom
import { storeAnonymousShell } from '@utils/client-session/storage'
import { describe, expect, it, vi } from 'vitest'
import {
  json,
  realShell,
  resetRecoveryEachTest,
  stubCreation,
} from '@player/__tests__/helpers/progress-recovery'
import { createMangaProgressSync } from '@player/engines/manga/progress'

resetRecoveryEachTest()

const entry = {
  mangaId: 13,
  source: 'api',
  chapterId: '42',
  chapterNumber: 3,
  page: 1,
  pageCount: 20,
  updatedAt: 10_000,
}
const sync = (fetchImpl: () => Promise<Response>) =>
  createMangaProgressSync({
    fetchImpl,
    canSync: () => true,
    userId: () => null,
  })

describe('manga progress write recovery', () => {
  it('recovers the session once and retries on a 401 with a stale guest shell', async () => {
    storeAnonymousShell('anon-stale')
    const creation = stubCreation()
    const write = vi
      .fn()
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValue(json({}, 200))
    sync(write).record(entry)
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2))
    expect(creation).toHaveBeenCalledTimes(1)
  })

  it('does not retry a real user 401', async () => {
    localStorage.setItem('anidev:shell:v1', realShell())
    const creation = stubCreation()
    const write = vi.fn(async () => json({}, 401))
    sync(write).record(entry)
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(write).toHaveBeenCalledTimes(1)
    expect(creation).not.toHaveBeenCalled()
  })

  it('sends the exit flush (keepalive) only once, even on a 401', async () => {
    storeAnonymousShell('anon-stale')
    const creation = stubCreation()
    const write = vi.fn(async () => json({}, 401))
    const instance = sync(write)
    instance.record({ ...entry, updatedAt: 10_000 })
    await vi.waitFor(() => expect(write).toHaveBeenCalled())
    write.mockClear()
    creation.mockClear()
    instance.record({ ...entry, updatedAt: 10_001, page: 2 })
    instance.flush()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(write).toHaveBeenCalledTimes(1)
    expect(creation).not.toHaveBeenCalled()
  })
})
