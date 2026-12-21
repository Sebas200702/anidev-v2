/**
 * Page list cache of the continue-reading thumbnails.
 *
 * @module domains/manga/__tests__/cache/manga-page-list-cache
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const redis = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis }))

import {
  MANGA_PAGE_LIST_TTL_SECONDS,
  getCachedMangaPageList,
  setCachedMangaPageList,
} from '@manga/cache/manga-page-list'

const list = { urls: ['https://cdn/p0.jpg'], headers: { Referer: 'r' } }

beforeEach(() => vi.clearAllMocks())

describe('manga page list cache', () => {
  it('stores the list under a versioned key with a short TTL', async () => {
    await setCachedMangaPageList(13, 5, list)
    expect(redis.set).toHaveBeenCalledWith(
      'manga:pages:v1:13:5',
      JSON.stringify(list),
      'EX',
      MANGA_PAGE_LIST_TTL_SECONDS
    )
    expect(MANGA_PAGE_LIST_TTL_SECONDS).toBe(600)
  })

  it('reads a hit back and a miss as undefined', async () => {
    redis.get.mockResolvedValueOnce(JSON.stringify(list))
    await expect(getCachedMangaPageList(13, 5)).resolves.toEqual(list)
    redis.get.mockResolvedValueOnce(null)
    await expect(getCachedMangaPageList(13, 5)).resolves.toBeUndefined()
  })

  it('fails open when Dragonfly is down', async () => {
    redis.get.mockRejectedValue(new Error('down'))
    redis.set.mockRejectedValue(new Error('down'))
    await expect(getCachedMangaPageList(13, 5)).resolves.toBeUndefined()
    await expect(setCachedMangaPageList(13, 5, list)).resolves.toBeUndefined()
  })
})
