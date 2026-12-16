/**
 * Pins the manga detail cache keys.
 *
 * @module domains/manga/__tests__/cache/manga-detail-keys
 */
import { describe, expect, it } from 'vitest'
import { mangaDetailCacheKeys } from '@manga/cache/manga-detail/keys'

describe('mangaDetailCacheKeys', () => {
  it('versions the detail key: slug and url changed shape', () => {
    expect(mangaDetailCacheKeys.detail(2)).toBe('manga:detail:v2:2')
  })
})
