/**
 * Pins every versioned cache key string to its pre-`CACHE_VERSIONS` literal.
 *
 * @module lib/cache/__tests__/cache-keys
 * @remarks
 * Moving the `:vN` suffixes into `CACHE_VERSIONS` must not change a single
 * key (a changed key is a cold cache in production). `@lib/cache` is mocked.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const { cacheGet, cacheSet } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet,
  cacheSet,
  cacheDel: vi.fn(),
}))

const { CacheKeyPrefix } = await import('@lib/cache/config')
const { animeFullCache } = await import('@anime/cache/anime-full')
const { animeCharacterCache } = await import('@anime/cache/anime-character')
const { animeStaffCache } = await import('@anime/cache/anime-staff')
const { animeDetailsCache } = await import('@anime/cache/anime')
const { animeListCache, animeListTotalCache, animeListItemsCache } =
  await import('@anime/cache/anime-list')
const { animeTimelineCache } = await import('@anime/cache/anime-timeline')
const { animeCarouselCache } = await import('@anime/cache/anime-carousel')
const { animeFeatureCache } = await import('@anime/cache/anime-feature')
const { animeSourceMangaCache } = await import(
  '@anime/cache/anime-source-manga'
)
const { animeMusicCache } = await import('@music/cache/anime-music')
const { musicListCache } = await import('@music/cache/music-list')
const { musicCache } = await import('@music/cache/music')
const { mangaDetailCache, mangaFullCache, mangaRelatedCache } = await import(
  '@manga/cache/manga-detail'
)
const { mangaListCache } = await import('@manga/cache/manga-list')
const { catalogSearchAllCache } = await import('@search/cache/search-all')
const { searchPreviewCache } = await import('@search/cache/search-preview')
const { searchTrendingCache } = await import('@search/cache/search-trending')
const { homeTrendingCache } = await import('@search/cache/home-trending')
const { userProfileCache } = await import('@user/cache')
const { producerCacheKeys } = await import('@producer/cache/producer-cache')

describe('versioned cache keys are byte-identical to the legacy literals', () => {
  it('anime payload keys', () => {
    expect(animeFullCache.key(1)).toBe('anime:full:v8:1')
    expect(animeCharacterCache.key(1)).toBe('anime:characters:v4:1')
    expect(animeStaffCache.key(1)).toBe('anime:staff:v3:1')
    expect(animeDetailsCache.key(1)).toBe('anime:details:v4:1')
    expect(animeTimelineCache.key(1)).toBe('anime:timeline:v2:1')
    expect(animeSourceMangaCache.key(1)).toBe('anime:source-manga:v3:1')
    expect(animeListCache.key({ page: 1 } as never)).toMatch(
      /^anime:list:v6:\{/
    )
    expect(animeListTotalCache.key({ page: 1 } as never)).toMatch(
      /^anime:list:v6:total:\{/
    )
    expect(animeListItemsCache.key({ page: 1 } as never)).toMatch(
      /^anime:list:v6:\{.*\}:items$/
    )
    expect(animeCarouselCache.key({})).toBe(
      'anime:carousel:pool:v6:gany:yany-now'
    )
    expect(animeFeatureCache.key('banner', {})).toMatch(
      /^anime:carousel:feature:v7:banner:/
    )
  })

  it('music payload keys', () => {
    expect(animeMusicCache.key(1)).toBe('music:anime:v4:1')
    expect(musicCache.key(1)).toBe('music:details:v4:1')
    expect(musicListCache.key({ page: 1 } as never)).toMatch(
      /^music:list:v8:\{/
    )
  })

  it('manga and producer payload keys', () => {
    expect(mangaDetailCache.key(1)).toBe('manga:detail:v3:1')
    expect(mangaFullCache.key(1)).toBe('manga:full:v3:1')
    expect(mangaRelatedCache.key(1)).toBe('manga:related:v5:1')
    expect(mangaListCache.key({ page: 1 } as never)).toMatch(
      /^manga:list:v7:\{/
    )
    expect(producerCacheKeys.studioPage(1)).toBe(
      'producer:details:studio-page:v7:1'
    )
    expect(producerCacheKeys.magazinePage(1)).toBe(
      'producer:details:magazine-page:v7:1'
    )
  })

  it('versioned prefix values', () => {
    expect(CacheKeyPrefix.AnimeList).toBe('anime:list:v6')
    expect(CacheKeyPrefix.AnimeDetails).toBe('anime:details:v4')
    expect(CacheKeyPrefix.AnimeTimeline).toBe('anime:timeline:v2')
    expect(CacheKeyPrefix.MusicDetails).toBe('music:details:v4')
    expect(CacheKeyPrefix.MusicList).toBe('music:list:v8')
    expect(CacheKeyPrefix.MusicArtistSearch).toBe('music:artist-search:v6')
    expect(CacheKeyPrefix.RichTextLinks).toBe('rich-text:links:v1')
    expect(CacheKeyPrefix.SearchAll).toBe('search:all:v8')
    expect(CacheKeyPrefix.SearchTrending).toBe('search:trending:v1')
    expect(CacheKeyPrefix.SearchPreview).toBe('search:preview:v7')
    expect(CacheKeyPrefix.HomeTrending).toBe('search:home-trending:v8')
  })
})

describe('literal-suffix caches keep their legacy version', () => {
  it('pins the remaining versions and the exported view constants', async () => {
    const { CACHE_VERSIONS } = await import('@lib/cache/versions')
    expect(CACHE_VERSIONS).toMatchObject({
      searchFacetCounts: 2,
      searchProducers: 7,
      characterSearch: 5,
      characterBrowseCount: 2,
      personSearch: 4,
      characterProfile: 5,
      personProfile: 6,
      characterAppearances: 4,
      personVoices: 4,
      personCredits: 4,
      personDecadeAnime: 4,
      personPositionCredits: 4,
      artistDetail: 12,
    })
    const people = await import('@people/constants')
    expect(people.CHARACTER_SEARCH_CACHE_VIEW).toBe('search:v5')
    expect(people.CHARACTER_BROWSE_COUNT_CACHE_VIEW).toBe('browse-count:v2')
    expect(people.PERSON_SEARCH_CACHE_VIEW).toBe('search:v4')
    const cards = await import('@search/constants/cards')
    expect(cards.SEARCH_PRODUCERS_CACHE_SCOPE).toBe('search:v7')
  })
})

describe('search and user cache keys are byte-identical to the legacy literals', () => {
  it('search payload keys', () => {
    expect(catalogSearchAllCache.key({ q: 'frieren', limit: 2 })).toBe(
      'search:all:v8:{"limit":2,"q":"frieren"}'
    )
    expect(catalogSearchAllCache.staleKey({ q: 'frieren', limit: 2 })).toBe(
      'search:all:v8:{"limit":2,"q":"frieren"}:stale'
    )
    expect(searchPreviewCache.key({ type: 'anime', id: 52991 })).toBe(
      'search:preview:v7:anime:52991'
    )
    expect(searchTrendingCache.key(8)).toBe('search:trending:v1:8')
    expect(homeTrendingCache.key()).toBe('search:home-trending:v8')
    expect(userProfileCache.key('bob')).toBe('user:profile:bob')
  })
})
