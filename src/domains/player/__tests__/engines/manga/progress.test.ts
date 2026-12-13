import { describe, expect, it } from 'vitest'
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
    expect(storage.getItem('anidev:manga:progress:api:13:42')).toBe('9')
    storage.setItem('anidev:manga:progress:api:13:42', '24.952')
    expect(store.read('api', ref)).toBe(24)
  })

  it('ignores corrupt values and unusable storage', () => {
    const storage = memoryStorage()
    storage.setItem('anidev:manga:progress:api:13:42', 'garbage')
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
