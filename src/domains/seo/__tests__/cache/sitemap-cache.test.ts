/**
 * Keys and TTLs of the sitemap caches: a changed key is a cold cache.
 *
 * @module domains/seo/__tests__/cache/sitemap-cache
 */
import { describe, expect, it, vi } from 'vitest'
import { CacheTtl } from '@lib/cache/ttl'

vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

const { sitemapLayoutCache, sitemapRowsCache, sitemapXmlCache } = await import(
  '@seo/cache/sitemap-cache'
)
const { cacheSet } = await import('@lib/cache/cache-primitives')

describe('sitemap caches', () => {
  it('keys the XML documents by name', () => {
    expect(sitemapXmlCache.key('index')).toBe('seo:sitemap:index')
    expect(sitemapXmlCache.key('anime-3')).toBe('seo:sitemap:anime-3')
    expect(sitemapXmlCache.staleKey('index')).toBe('seo:sitemap:index:stale')
  })

  it('keys the layouts and row lists by segment', () => {
    expect(sitemapLayoutCache.key('manga')).toBe('seo:sitemap:layout:manga')
    expect(sitemapRowsCache.key('studio')).toBe('seo:sitemap:rows:studio')
  })

  it('stores every sitemap payload for a day', async () => {
    await sitemapXmlCache.set('index', '<xml/>')
    expect(cacheSet).toHaveBeenLastCalledWith('seo:sitemap:index', '<xml/>', {
      ttlSeconds: CacheTtl.Long,
    })
  })
})
