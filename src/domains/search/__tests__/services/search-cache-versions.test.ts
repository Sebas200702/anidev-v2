/**
 * Cache-key versions of the catalog searches ranked by match closeness.
 *
 * @module domains/search/__tests__/services/search-cache-versions
 * @remarks
 * Search pages are cached for up to a day. When their order changes, the key
 * version is bumped so pages ranked by the previous rule are never served (v4/v6: folded matching).
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))

const { CacheKeyPrefix } = await import('@lib/cache/config')
const { animeListCache } = await import('@anime/cache/anime-list')
const { mangaListCache } = await import('@manga/cache/manga-list/cache')
const { musicListCache } = await import('@music/cache/music-list/cache')
const { PERSON_SEARCH_CACHE_VIEW } = await import('@people/constants')
const { SEARCH_PRODUCERS_CACHE_SCOPE } = await import('@search/constants')

const page = { page: 1, limit: 10 }

describe('relevance-ranked search cache keys', () => {
  it('versions the anime list', () => {
    expect(animeListCache.key({ ...page, query: 'naruto' })).toMatch(
      /^anime:list:v5:/
    )
  })

  it('versions the manga list', () => {
    expect(mangaListCache.key({ ...page, query: 'berserk' })).toMatch(
      /^manga:list:v4:/
    )
  })

  it('versions the music list', () => {
    expect(musicListCache.key({ ...page, query: 'yuusha' })).toMatch(
      /^music:list:v6:/
    )
  })

  it('versions the artist, staff and producer searches', () => {
    expect(CacheKeyPrefix.MusicArtistSearch).toBe('music:artist-search:v3')
    expect(PERSON_SEARCH_CACHE_VIEW).toBe('search:v3')
    expect(SEARCH_PRODUCERS_CACHE_SCOPE).toBe('search:v4')
  })
})
