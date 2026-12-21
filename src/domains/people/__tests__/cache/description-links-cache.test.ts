/**
 * Key and TTL of the description link cache: a changed key is a cold cache.
 *
 * @module domains/people/__tests__/cache/description-links-cache
 */
import { describe, expect, it, vi } from 'vitest'
import { CacheTtl } from '@lib/cache/ttl'

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

const { descriptionLinksCache } = await import(
  '@people/cache/description-links'
)
const { cacheSet } = await import('@lib/cache/cache-primitives')

describe('descriptionLinksCache', () => {
  it('keys the links by owner scope and ref digest', () => {
    expect(descriptionLinksCache.key('character:5', 'abc123')).toBe(
      'rich-text:links:v1:character:5:abc123'
    )
    expect(descriptionLinksCache.staleKey('character:5', 'abc123')).toBe(
      'rich-text:links:v1:character:5:abc123:stale'
    )
  })

  it('stores the links for a day', async () => {
    await descriptionLinksCache.set('character:5', 'abc123', {})
    expect(cacheSet).toHaveBeenLastCalledWith(
      'rich-text:links:v1:character:5:abc123',
      {},
      { ttlSeconds: CacheTtl.Long }
    )
  })
})
