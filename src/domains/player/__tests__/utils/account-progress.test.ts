// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

const shell = vi.hoisted(() => ({ id: null as string | null }))
vi.mock('@settings/utils/sync-mode', () => ({ isAccountSyncOn: () => true }))
vi.mock('@utils/client-session', () => ({
  readCachedShell: () => (shell.id ? { user: { id: shell.id } } : null),
}))

import { LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  readLocalProgress,
  writeLocalProgress,
} from '@player/engines/episode/progress'
import { MangaProgressStore } from '@player/engines/manga/progress'
import { createMangaProgressSync } from '@player/engines/manga/progress/sync'
import {
  migrateLegacyProgress,
  scopedStorageKey,
} from '@player/utils/storage-scope'
import {
  readLocalAnime,
  readLocalManga,
  seedLocalManga,
} from '@search/components/continue-shelf/local'
import { manga } from '@search/__tests__/components/continue-shelf/support'

let storage: Storage
beforeEach(() => {
  storage = installEnumerableStorage()
  shell.id = null
})
afterEach(() => vi.unstubAllGlobals())

const ref = { mangaId: '13', chapterId: '42', language: 'en' }
const meta = { pageCount: 20, chapterNumber: 3 }

describe('scopedStorageKey', () => {
  it('names the account or the guest namespace', () => {
    expect(scopedStorageKey('base', 'u1')).toBe('base:user:u1')
    expect(scopedStorageKey('base', null)).toBe('base:guest')
  })
})

describe('episode progress per account', () => {
  it('never shows A its own data to B, to a guest, or after switching back', () => {
    shell.id = 'a'
    writeLocalProgress(1, 3, 60, 1440, 5)
    shell.id = 'b'
    expect(readLocalProgress(1, 3)).toBeUndefined()
    expect(readLocalAnime(10)).toEqual([])
    shell.id = null
    expect(readLocalProgress(1, 3)).toBeUndefined()
    shell.id = 'a'
    expect(readLocalProgress(1, 3)?.seconds).toBe(60)
    expect(readLocalAnime(10)).toHaveLength(1)
    expect(storage.getItem(`${LOCAL_PROGRESS_KEY}:user:a`)).not.toBeNull()
  })

  it('moves legacy data to the guest namespace once and never to an account', () => {
    storage.setItem(
      LOCAL_PROGRESS_KEY,
      JSON.stringify({ '1:3': { seconds: 9, duration: 100, updatedAt: 2 } })
    )
    shell.id = 'a'
    expect(readLocalProgress(1, 3)).toBeUndefined()
    expect(storage.getItem(LOCAL_PROGRESS_KEY)).toBeNull()
    shell.id = null
    expect(readLocalProgress(1, 3)?.seconds).toBe(9)
    migrateLegacyProgress(storage)
    expect(readLocalProgress(1, 3)?.seconds).toBe(9)
    expect(storage.getItem(`${LOCAL_PROGRESS_KEY}:user:a`)).toBeNull()
  })
})

describe('manga progress per account', () => {
  it('keeps each account on its own pages and details', () => {
    const store = new MangaProgressStore(storage)
    shell.id = 'a'
    store.save('api', ref, 7, meta)
    shell.id = 'b'
    expect(store.read('api', ref)).toBeNull()
    expect(readLocalManga(10)).toEqual([])
    shell.id = 'a'
    expect(store.read('api', ref)).toBe(7)
    expect(readLocalManga(10)).toHaveLength(1)
  })

  it('moves legacy chapters to the guest namespace only', () => {
    storage.setItem('anidev:manga:progress:api:13:42', '5')
    storage.setItem(
      'anidev:manga:progress-meta:api:13:42',
      JSON.stringify({
        mangaId: 13,
        source: 'api',
        chapterId: '42',
        chapterNumber: 3,
        page: 5,
        pageCount: 20,
        updatedAt: 9,
      })
    )
    const store = new MangaProgressStore(storage)
    shell.id = 'a'
    expect(store.read('api', ref)).toBeNull()
    expect(readLocalManga(10)).toEqual([])
    shell.id = null
    expect(store.read('api', ref)).toBe(5)
    expect(readLocalManga(10)).toHaveLength(1)
    expect(storage.getItem('anidev:manga:progress:api:13:42')).toBeNull()
  })

  it('seeds an account entry into the current namespace only', () => {
    shell.id = 'a'
    seedLocalManga(manga(13))
    shell.id = 'b'
    expect(readLocalManga(10)).toEqual([])
    shell.id = 'a'
    expect(readLocalManga(10)).toHaveLength(1)
  })

  it('never flushes the held position of A into the session of B', async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response(null, { status: 204 }))
    )
    const sync = createMangaProgressSync({
      fetchImpl,
      canSync: () => true,
      ensureSession: async () => true,
    })
    const record = (updatedAt: number, page: number) => ({
      mangaId: 13,
      source: 'api',
      chapterId: '42',
      chapterNumber: 3,
      page,
      pageCount: 20,
      updatedAt,
    })
    shell.id = 'a'
    sync.record(record(10_000, 1))
    sync.record(record(11_000, 2))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    shell.id = 'b'
    sync.flush()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('sends nothing for a guest', () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response(null, { status: 204 }))
    )
    const store = new MangaProgressStore(
      storage,
      createMangaProgressSync({ fetchImpl, canSync: () => false })
    )
    store.save('api', ref, 3, meta)
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
