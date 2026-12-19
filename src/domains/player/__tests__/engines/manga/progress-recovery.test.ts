// @vitest-environment happy-dom
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { resetEnsureSession } from '@utils/ensure-session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMangaProgressSync } from '@player/engines/manga/progress'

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
