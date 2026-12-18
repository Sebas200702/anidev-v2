import { describe, expect, it, vi } from 'vitest'
import { MangaProgressStore } from '@player/engines/manga'

const memoryStorage = (): Storage => {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
  } as Storage
}

const ref = { mangaId: '13', chapterId: '42', language: 'en' }

describe('MangaProgressStore', () => {
  it('stores the page index per chapter', () => {
    const store = new MangaProgressStore(memoryStorage())
    store.save('api', ref, 7)
    expect(store.read('api', ref)).toBe(7)
    expect(store.read('api', { ...ref, chapterId: '43' })).toBeNull()
  })

  it('stores whole pages only and floors a legacy fraction on read', () => {
    const storage = memoryStorage()
    const store = new MangaProgressStore(storage)
    store.save('api', ref, 9.411)
    expect(storage.getItem('anidev:manga:progress:guest:api:13:42')).toBe('9')
    storage.setItem('anidev:manga:progress:guest:api:13:42', '24.952')
    expect(store.read('api', ref)).toBe(24)
  })

  it('ignores corrupt values and unusable storage', () => {
    const storage = memoryStorage()
    storage.setItem('anidev:manga:progress:guest:api:13:42', 'garbage')
    expect(new MangaProgressStore(storage).read('api', ref)).toBeNull()
    const broken = new MangaProgressStore({
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage)
    expect(() => broken.save('api', ref, 1)).not.toThrow()
    expect(broken.read('api', ref)).toBeNull()
  })
})

describe('MangaProgressStore details', () => {
  const meta = { pageCount: 20, chapterNumber: 12.5 }

  it('keeps the page value as is and records the details beside it', () => {
    const storage = memoryStorage()
    const store = new MangaProgressStore(storage, undefined, () => 5000)
    store.save('api', ref, 7, meta)
    expect(storage.getItem('anidev:manga:progress:guest:api:13:42')).toBe('7')
    expect(
      JSON.parse(
        storage.getItem('anidev:manga:progress-meta:guest:api:13:42') ?? ''
      )
    ).toEqual({
      mangaId: 13,
      source: 'api',
      chapterId: '42',
      chapterNumber: 12.5,
      page: 7,
      pageCount: 20,
      updatedAt: 5000,
    })
    expect(store.read('api', ref)).toBe(7)
  })

  it('writes no details without meta or with a non-numeric manga id', () => {
    const storage = memoryStorage()
    const store = new MangaProgressStore(storage)
    store.save('api', ref, 1)
    store.save('api', { ...ref, mangaId: 'abc' }, 1, meta)
    expect(
      storage.getItem('anidev:manga:progress-meta:guest:api:13:42')
    ).toBeNull()
    expect(
      storage.getItem('anidev:manga:progress-meta:guest:api:abc:42')
    ).toBeNull()
  })

  it('hands the record to the account sender even when storage fails', () => {
    const record = vi.fn()
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full')
      },
    } as unknown as Storage
    new MangaProgressStore(broken, { record, flush: vi.fn() }, () => 9).save(
      'api',
      ref,
      3,
      meta
    )
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ mangaId: 13, page: 3, updatedAt: 9 })
    )
  })

  it('still resumes the plain page-index values older builds wrote', () => {
    const storage = memoryStorage()
    storage.setItem('anidev:manga:progress:guest:api:13:42', '4')
    expect(new MangaProgressStore(storage).read('api', ref)).toBe(4)
  })
})
