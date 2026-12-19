/**
 * Pins the manga detail cache keys.
 *
 * @module domains/manga/__tests__/cache/manga-detail-keys
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  cacheDel: vi.fn(),
}))
import {
  mangaDetailCache,
  mangaFullCache,
  mangaRelatedCache,
} from '@manga/cache/manga-detail'

describe('manga detail caches', () => {
  it('versions the detail key: slug and url changed shape', () => {
    expect(mangaDetailCache.key(2)).toBe('manga:detail:v2:2')
    expect(mangaDetailCache.staleKey(2)).toBe('manga:detail:v2:2:stale')
  })

  it('pins the full and related keys', () => {
    expect(mangaFullCache.key(2)).toBe('manga:full:v2:2')
    expect(mangaRelatedCache.key(2)).toBe('manga:related:v3:2')
  })
})
