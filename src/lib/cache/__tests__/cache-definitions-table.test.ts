/**
 * Frozen table of every `defineCache` definition: key, stale key and the TTLs written to the primitives.
 *
 * @module lib/cache/__tests__/cache-definitions-table
 * @remarks
 * Literals were captured from the pre-refactor key formats; any drift means a cold cache or a
 * changed expiry in production. `@lib/cache/cache-primitives` is mocked; `withCache`/`withStaleCache` are real.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cacheGet, cacheSet, cacheDel } = vi.hoisted(() => ({
  cacheGet: vi.fn(),
  cacheSet: vi.fn(),
  cacheDel: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({ cacheGet, cacheSet, cacheDel }))

interface Row {
  name: string
  path: string
  accessor: string
  args: unknown[]
  key: string
  staleKey: string
  /** TTL written for the fresh key. */
  ttl: number
  /** TTL written for the `:stale` snapshot. */
  staleTtl: number
}

const ROWS: Row[] = [
  {
    name: 'animeBackdropCache',
    path: '@anime/cache/anime-backdrop/cache',
    accessor: 'animeBackdropCache',
    args: [5] as unknown[],
    key: 'anime:backdrop:5',
    staleKey: 'anime:backdrop:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeCarouselCache',
    path: '@anime/cache/anime-carousel/cache',
    accessor: 'animeCarouselCache',
    args: [{ genreId: 7, years: { from: 2000, to: 2010 } }] as unknown[],
    key: 'anime:carousel:pool:v2:g7:y2000-2010',
    staleKey: 'anime:carousel:pool:v2:g7:y2000-2010:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeCharacterCache',
    path: '@anime/cache/anime-character/cache',
    accessor: 'animeCharacterCache',
    args: [5] as unknown[],
    key: 'anime:characters:v2:5',
    staleKey: 'anime:characters:v2:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeEpisodesCache.page',
    path: '@anime/cache/anime-episodes/cache',
    accessor: 'animeEpisodesCache.page',
    args: [42, 1, 10] as unknown[],
    key: 'anime:episodes:42:1:10',
    staleKey: 'anime:episodes:42:1:10:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeEpisodesCache.episode',
    path: '@anime/cache/anime-episodes/cache',
    accessor: 'animeEpisodesCache.episode',
    args: [42, 3] as unknown[],
    key: 'anime:episode:42:3',
    staleKey: 'anime:episode:42:3:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeFeatureCache',
    path: '@anime/cache/anime-feature/cache',
    accessor: 'animeFeatureCache',
    args: ['trending', { genreId: 7 }] as unknown[],
    key: 'anime:carousel:feature:v3:trending:g7:yany-now',
    staleKey: 'anime:carousel:feature:v3:trending:g7:yany-now:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeFullCache',
    path: '@anime/cache/anime-full/cache',
    accessor: 'animeFullCache',
    args: [5] as unknown[],
    key: 'anime:full:v6:5',
    staleKey: 'anime:full:v6:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'animeListCache',
    path: '@anime/cache/anime-list/cache',
    accessor: 'animeListCache',
    args: [{ type: 'tv', page: 2 }] as unknown[],
    key: 'anime:list:v5:{"page":2,"type":"tv"}',
    staleKey: 'anime:list:v5:{"page":2,"type":"tv"}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'animeListTotalCache',
    path: '@anime/cache/anime-list/cache',
    accessor: 'animeListTotalCache',
    args: [
      { type: 'tv', page: 2, limit: 24, sort: 'a', order: 'asc' },
    ] as unknown[],
    key: 'anime:list:v5:total:{"type":"tv"}',
    staleKey: 'anime:list:v5:total:{"type":"tv"}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'animeListItemsCache',
    path: '@anime/cache/anime-list/cache',
    accessor: 'animeListItemsCache',
    args: [{ type: 'tv', page: 2 }] as unknown[],
    key: 'anime:list:v5:{"page":2,"type":"tv"}:items',
    staleKey: 'anime:list:v5:{"page":2,"type":"tv"}:items:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeMediaCache',
    path: '@anime/cache/anime-media/cache',
    accessor: 'animeMediaCache',
    args: [5] as unknown[],
    key: 'anime:media:5',
    staleKey: 'anime:media:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeRelatedCache',
    path: '@anime/cache/anime-related/cache',
    accessor: 'animeRelatedCache',
    args: [5] as unknown[],
    key: 'anime:related:5',
    staleKey: 'anime:related:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'animeSourceMangaCache',
    path: '@anime/cache/anime-source-manga/cache',
    accessor: 'animeSourceMangaCache',
    args: [5] as unknown[],
    key: 'anime:source-manga:v2:5',
    staleKey: 'anime:source-manga:v2:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeStaffCache',
    path: '@anime/cache/anime-staff/cache',
    accessor: 'animeStaffCache',
    args: [5] as unknown[],
    key: 'anime:staff:v2:5',
    staleKey: 'anime:staff:v2:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeTimelineCache',
    path: '@anime/cache/anime-timeline/cache',
    accessor: 'animeTimelineCache',
    args: [5] as unknown[],
    key: 'anime:timeline:v1:5',
    staleKey: 'anime:timeline:v1:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeDetailsCache',
    path: '@anime/cache/anime/cache',
    accessor: 'animeDetailsCache',
    args: [5] as unknown[],
    key: 'anime:details:v2:5',
    staleKey: 'anime:details:v2:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'mangaDetailCache',
    path: '@manga/cache/manga-detail/cache',
    accessor: 'mangaDetailCache',
    args: [5] as unknown[],
    key: 'manga:detail:v2:5',
    staleKey: 'manga:detail:v2:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'mangaFullCache',
    path: '@manga/cache/manga-detail/cache',
    accessor: 'mangaFullCache',
    args: [5] as unknown[],
    key: 'manga:full:v2:5',
    staleKey: 'manga:full:v2:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'mangaRelatedCache',
    path: '@manga/cache/manga-detail/cache',
    accessor: 'mangaRelatedCache',
    args: [5] as unknown[],
    key: 'manga:related:v2:5',
    staleKey: 'manga:related:v2:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'mangaListCache',
    path: '@manga/cache/manga-list/cache',
    accessor: 'mangaListCache',
    args: [{ page: 2 }] as unknown[],
    key: 'manga:list:v4:{"page":2}',
    staleKey: 'manga:list:v4:{"page":2}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'mangaListItemsCache',
    path: '@manga/cache/manga-list/cache',
    accessor: 'mangaListItemsCache',
    args: [{ page: 2 }] as unknown[],
    key: 'manga:list:v4:{"page":2}:items',
    staleKey: 'manga:list:v4:{"page":2}:items:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'animeMusicCache',
    path: '@music/cache/anime-music-cache',
    accessor: 'animeMusicCache',
    args: [5] as unknown[],
    key: 'music:anime:v3:5',
    staleKey: 'music:anime:v3:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'artistDetailCache',
    path: '@music/cache/artist-detail/cache',
    accessor: 'artistDetailCache',
    args: [5] as unknown[],
    key: 'music:artist-detail:detail:v4:5',
    staleKey: 'music:artist-detail:detail:v4:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'artistAnimeCache',
    path: '@music/cache/artist-detail/cache',
    accessor: 'artistAnimeCache',
    args: [{ id: 5, page: 1 }] as unknown[],
    key: 'music:artist-detail:anime:{"id":5,"page":1}',
    staleKey: 'music:artist-detail:anime:{"id":5,"page":1}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'artistSearchCache',
    path: '@music/cache/artist-search/cache',
    accessor: 'artistSearchCache',
    args: [{ q: 'a', page: 1 }] as unknown[],
    key: 'music:artist-search:v3:{"page":1,"q":"a"}',
    staleKey: 'music:artist-search:v3:{"page":1,"q":"a"}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'musicListCache',
    path: '@music/cache/music-list/cache',
    accessor: 'musicListCache',
    args: [{ q: 'a' }] as unknown[],
    key: 'music:list:v6:{"q":"a"}',
    staleKey: 'music:list:v6:{"q":"a"}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'musicListItemsCache',
    path: '@music/cache/music-list/cache',
    accessor: 'musicListItemsCache',
    args: [{ q: 'a' }] as unknown[],
    key: 'music:list:v6:{"q":"a"}:items',
    staleKey: 'music:list:v6:{"q":"a"}:items:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'musicSourcesCache',
    path: '@music/cache/music-sources/cache',
    accessor: 'musicSourcesCache',
    args: [5] as unknown[],
    key: 'music-src:5',
    staleKey: 'music-src:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'musicCache',
    path: '@music/cache/music/cache',
    accessor: 'musicCache',
    args: [5] as unknown[],
    key: 'music:details:v2:5',
    staleKey: 'music:details:v2:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'descriptionLinksCache',
    path: '@people/cache/description-links/cache',
    accessor: 'descriptionLinksCache',
    args: ['character', 'abc123'] as unknown[],
    key: 'rich-text:links:v1:character:abc123',
    staleKey: 'rich-text:links:v1:character:abc123:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'producerListCache',
    path: '@producer/cache/producer-cache/cache',
    accessor: 'producerListCache',
    args: [{ q: 'x', page: 1 }] as unknown[],
    key: 'producer:list:{"page":1,"q":"x"}',
    staleKey: 'producer:list:{"page":1,"q":"x"}:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'producerDetailsCache',
    path: '@producer/cache/producer-cache/cache',
    accessor: 'producerDetailsCache',
    args: [5] as unknown[],
    key: 'producer:details:5',
    staleKey: 'producer:details:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'producerStudioPageCache',
    path: '@producer/cache/producer-cache/cache',
    accessor: 'producerStudioPageCache',
    args: [5] as unknown[],
    key: 'producer:details:studio-page:v3:5',
    staleKey: 'producer:details:studio-page:v3:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'producerMagazinePageCache',
    path: '@producer/cache/producer-cache/cache',
    accessor: 'producerMagazinePageCache',
    args: [5] as unknown[],
    key: 'producer:details:magazine-page:v2:5',
    staleKey: 'producer:details:magazine-page:v2:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'catalogStatsCache',
    path: '@search/cache/catalog-stats/cache',
    accessor: 'catalogStatsCache',
    args: [] as unknown[],
    key: 'search:catalog-stats:v1',
    staleKey: 'search:catalog-stats:v1:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'homeTrendingCache',
    path: '@search/cache/home-trending/cache',
    accessor: 'homeTrendingCache',
    args: [] as unknown[],
    key: 'search:home-trending:v3',
    staleKey: 'search:home-trending:v3:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'catalogSearchAllCache',
    path: '@search/cache/search-all/cache',
    accessor: 'catalogSearchAllCache',
    args: [{ q: 'a' }] as unknown[],
    key: 'search:all:v4:{"q":"a"}',
    staleKey: 'search:all:v4:{"q":"a"}:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'facetCountsCache',
    path: '@search/cache/search-facets/cache',
    accessor: 'facetCountsCache',
    args: ['anime'] as unknown[],
    key: 'search:facet-counts:v1:anime',
    staleKey: 'search:facet-counts:v1:anime:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'searchPreviewCache',
    path: '@search/cache/search-preview/cache',
    accessor: 'searchPreviewCache',
    args: [{ type: 'anime', id: 5 }] as unknown[],
    key: 'search:preview:v3:anime:5',
    staleKey: 'search:preview:v3:anime:5:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'searchStudiosCache',
    path: '@search/cache/search-producers/cache',
    accessor: 'searchStudiosCache',
    args: [{ q: 'a' }] as unknown[],
    key: 'producer:list:search:v4:studios:{"q":"a"}',
    staleKey: 'producer:list:search:v4:studios:{"q":"a"}:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'searchMagazinesCache',
    path: '@search/cache/search-producers/cache',
    accessor: 'searchMagazinesCache',
    args: [{ q: 'a' }] as unknown[],
    key: 'producer:list:search:v4:magazines:{"q":"a"}',
    staleKey: 'producer:list:search:v4:magazines:{"q":"a"}:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'searchTrendingCache',
    path: '@search/cache/search-trending/cache',
    accessor: 'searchTrendingCache',
    args: [5] as unknown[],
    key: 'search:trending:v1:5',
    staleKey: 'search:trending:v1:5:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'sitemapXmlCache',
    path: '@seo/cache/sitemap-cache/cache',
    accessor: 'sitemapXmlCache',
    args: ['main'] as unknown[],
    key: 'seo:sitemap:main',
    staleKey: 'seo:sitemap:main:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'sitemapLayoutCache',
    path: '@seo/cache/sitemap-cache/cache',
    accessor: 'sitemapLayoutCache',
    args: ['anime'] as unknown[],
    key: 'seo:sitemap:layout:anime',
    staleKey: 'seo:sitemap:layout:anime:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'sitemapRowsCache',
    path: '@seo/cache/sitemap-cache/cache',
    accessor: 'sitemapRowsCache',
    args: ['anime'] as unknown[],
    key: 'seo:sitemap:rows:anime',
    staleKey: 'seo:sitemap:rows:anime:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'profileGalleryCache',
    path: '@user/cache/profile-gallery/cache',
    accessor: 'profileGalleryCache',
    args: [] as unknown[],
    key: 'user:gallery:v1',
    staleKey: 'user:gallery:v1:stale',
    ttl: 86400,
    staleTtl: 2592000,
  },
  {
    name: 'userAppearanceCache',
    path: '@user/cache/user-appearance/cache',
    accessor: 'userAppearanceCache',
    args: ['u1'] as unknown[],
    key: 'user:appearance:v3:u1',
    staleKey: 'user:appearance:v3:u1:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
  {
    name: 'userProfileCache',
    path: '@user/cache/user-profile/cache',
    accessor: 'userProfileCache',
    args: ['u1'] as unknown[],
    key: 'user:profile:u1',
    staleKey: 'user:profile:u1:stale',
    ttl: 3600,
    staleTtl: 2592000,
  },
]

interface Loaded {
  key: (...args: unknown[]) => string
  staleKey: (...args: unknown[]) => string
  wrap: (...args: unknown[]) => Promise<unknown>
  wrapStale: (...args: unknown[]) => Promise<unknown>
}

const writes = (): [string, number | undefined][] =>
  cacheSet.mock.calls.map(([key, , options]) => [key, options?.ttlSeconds])

const load = async ({ path, accessor }: Row): Promise<Loaded> => {
  const mod = (await import(/* @vite-ignore */ path)) as Record<string, unknown>
  return accessor
    .split('.')
    .reduce<unknown>(
      (acc, part) => (acc as Record<string, unknown>)[part],
      mod
    ) as Loaded
}

beforeEach(() => {
  vi.clearAllMocks()
  cacheGet.mockResolvedValue(null)
})

describe('defineCache definitions', () => {
  it('covers every definition', () => {
    expect(ROWS).toHaveLength(48)
  })

  it.each(ROWS)('$name keeps key, stale key and TTLs', async (row) => {
    const def = await load(row)

    expect(def.key(...row.args)).toBe(row.key)
    expect(def.staleKey(...row.args)).toBe(row.staleKey)

    await def.wrapStale(...row.args, async () => 'value')
    expect(writes()).toEqual([
      [row.key, row.ttl],
      [row.staleKey, row.staleTtl],
    ])

    cacheSet.mockClear()
    await def.wrap(...row.args, async () => 'value')
    expect(writes()).toEqual([[row.key, row.ttl]])
  })
})

describe('withPeopleCache', () => {
  it.each([{ ttl: 86400 as const }, { ttl: 3600 as const }])(
    'writes the caller key with ttl $ttl and the 30d stale snapshot',
    async ({ ttl }) => {
      const { withPeopleCache } = await import(
        '@people/cache/people-cache/cache'
      )
      const key = 'people:person:detail:{"id":5}'

      await withPeopleCache(key, ttl, async () => 'v')

      expect(writes()).toEqual([
        [key, ttl],
        [`${key}:stale`, 2592000],
      ])
    }
  )
})
