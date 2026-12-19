import { describe, expect, it, vi } from 'vitest'
import type { MangaFilters } from '@manga/types'

const cacheGetMock = vi.fn()
const cacheSetMock = vi.fn()

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: (...args: unknown[]) => cacheGetMock(...args),
  cacheSet: (...args: unknown[]) => cacheSetMock(...args),
  cacheDel: vi.fn(),
}))

import {
  mangaListCache,
  mangaListItemsCache,
} from '@manga/cache/manga-list/cache'

describe('mangaListCache', () => {
  it('builds a stable key', () => {
    const key = mangaListCache.key({ page: 1, limit: 10 } as MangaFilters)
    expect(key).toBe('manga:list:v5:{"limit":10,"page":1}')
    expect(
      mangaListItemsCache.key({ page: 1, limit: 10 } as MangaFilters)
    ).toBe('manga:list:v5:{"limit":10,"page":1}:items')
  })

  it('get delegates to cacheGet', async () => {
    cacheGetMock.mockResolvedValue({ list: [], total: 0 })
    const res = await mangaListCache.get({ page: 1, limit: 10 } as MangaFilters)
    expect(res).toEqual({ list: [], total: 0 })
  })

  it('set delegates to cacheSet', async () => {
    cacheSetMock.mockResolvedValue(undefined)
    await mangaListCache.set({ page: 1, limit: 10 } as MangaFilters, {
      list: [],
      total: 0,
    })
    expect(cacheSetMock).toHaveBeenCalled()
  })
})

describe('mangaListCache — magazine', () => {
  it('varies the key by magazine ids', () => {
    const base = { page: 1, limit: 10 } as MangaFilters
    const plain = mangaListCache.key(base)
    const first = mangaListCache.key({ ...base, magazine: [83] })
    const second = mangaListCache.key({ ...base, magazine: [84] })
    expect(first).not.toBe(plain)
    expect(first).not.toBe(second)
  })
})
