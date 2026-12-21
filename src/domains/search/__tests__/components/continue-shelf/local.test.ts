// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'
import {
  readLocalAnime,
  readLocalManga,
  seedLocalManga,
} from '@search/components/continue-shelf/local'
import { manga } from './support'

let storage: Storage
beforeEach(() => {
  storage = installEnumerableStorage()
})
afterEach(() => vi.unstubAllGlobals())

const meta = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    mangaId: 5,
    source: 'api',
    chapterId: '9',
    chapterNumber: 2,
    page: 3,
    pageCount: 10,
    updatedAt: 1000,
    ...over,
  })

describe('readLocalAnime', () => {
  it('keeps the newest episode per anime, newest first', () => {
    storage.setItem(
      'anidev:player:progress',
      JSON.stringify({
        '1:1': { seconds: 10, duration: 100, updatedAt: 5 },
        '1:2': { seconds: 20, duration: 100, updatedAt: 9 },
        '2:1': { seconds: 5, duration: 50, updatedAt: 7 },
        '3:x': { seconds: 5, duration: 50, updatedAt: 7 },
        '4:1': { seconds: 'a', duration: 50, updatedAt: 7 },
        '5:1': null,
      })
    )
    expect(readLocalAnime(20)).toEqual([
      { malId: 1, number: 2, seconds: 20, duration: 100, updatedAt: 9 },
      { malId: 2, number: 1, seconds: 5, duration: 50, updatedAt: 7 },
    ])
    expect(readLocalAnime(1)).toHaveLength(1)
  })

  it('is empty for missing, corrupt or non-object storage', () => {
    expect(readLocalAnime(20)).toEqual([])
    storage.setItem('anidev:player:progress', '{oops')
    expect(readLocalAnime(20)).toEqual([])
    storage.setItem('anidev:player:progress', '5')
    expect(readLocalAnime(20)).toEqual([])
  })
})

describe('readLocalManga', () => {
  it('reads the reader details, newest chapter per manga', () => {
    storage.setItem('anidev:manga:progress-meta:api:5:9', meta())
    storage.setItem(
      'anidev:manga:progress-meta:api:5:10',
      meta({ chapterId: '10', updatedAt: 2000 })
    )
    storage.setItem('anidev:manga:progress:api:5:9', '3')
    storage.setItem('anidev:manga:progress-meta:api:6:1', 'garbage')
    storage.setItem('anidev:manga:progress-meta:api:7:1', 'null')
    storage.setItem(
      'anidev:manga:progress-meta:api:8:1',
      meta({ mangaId: 'x' })
    )
    storage.setItem(
      'anidev:manga:progress-meta:api:9:1',
      meta({ updatedAt: 'x' })
    )
    storage.setItem('anidev:manga:progress-meta:api:10:1', meta({ source: 3 }))
    storage.setItem(
      'anidev:manga:progress-meta:api:11:1',
      meta({ mangaId: 11, chapterNumber: 'x' })
    )
    const found = readLocalManga(20)
    expect(found.map(({ mangaId, chapterId }) => [mangaId, chapterId])).toEqual(
      [
        [5, '10'],
        [11, '9'],
      ]
    )
    expect(found[1].chapterNumber).toBeNull()
  })

  it('is empty when storage cannot be listed', () => {
    vi.stubGlobal('localStorage', null)
    expect(readLocalManga(20)).toEqual([])
  })
})

describe('seedLocalManga', () => {
  const read = () => ({
    page: storage.getItem('anidev:manga:progress:guest:api:2:42'),
    meta: JSON.parse(
      storage.getItem('anidev:manga:progress-meta:guest:api:2:42') ?? 'null'
    ),
  })

  it('writes the account page when this device has none', () => {
    seedLocalManga(manga(2, { page: 8, updatedAt: '1970-01-01T00:00:05.000Z' }))
    expect(read().page).toBe('8')
    expect(read().meta).toMatchObject({
      page: 8,
      mangaId: 2,
      chapterId: '42',
      updatedAt: 5000,
    })
  })

  it('overwrites an older local page but never a newer one', () => {
    seedLocalManga(manga(2, { page: 1, updatedAt: '1970-01-01T00:00:05.000Z' }))
    seedLocalManga(manga(2, { page: 9, updatedAt: '1970-01-01T00:00:09.000Z' }))
    expect(read().page).toBe('9')
    seedLocalManga(manga(2, { page: 4, updatedAt: '1970-01-01T00:00:07.000Z' }))
    expect(read().page).toBe('9')
  })

  it('ignores a bad date and unusable storage', () => {
    seedLocalManga(manga(2, { updatedAt: 'nope' }))
    expect(read().page).toBeNull()
    vi.stubGlobal('localStorage', null)
    expect(() => seedLocalManga(manga(2))).not.toThrow()
  })
})
