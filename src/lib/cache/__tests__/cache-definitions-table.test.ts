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

/** `[accessor, module path, call args, key, ttl]`; the stale key and TTL follow the shared rule. */
type RowTuple = [string, string, unknown[], string, number]

const STALE_TTL = 2592000

const ROWS: Row[] = (
  [
    [
      'animeBackdropCache',
      '@anime/cache/anime-backdrop/cache',
      [5],
      'anime:backdrop:5',
      86400,
    ],
    [
      'animeCarouselCache',
      '@anime/cache/anime-carousel/cache',
      [{ genreId: 7, years: { from: 2000, to: 2010 } }],
      'anime:carousel:pool:v6:g7:y2000-2010',
      86400,
    ],
    [
      'animeCharacterCache',
      '@anime/cache/anime-character/cache',
      [5],
      'anime:characters:v4:5',
      86400,
    ],
    [
      'animeEpisodesCache.page',
      '@anime/cache/anime-episodes/cache',
      [42, 1, 10],
      'anime:episodes:v3:42:1:10',
      86400,
    ],
    [
      'animeEpisodesCache.episode',
      '@anime/cache/anime-episodes/cache',
      [42, 3],
      'anime:episode:v3:42:3',
      86400,
    ],
    [
      'animeFeatureCache',
      '@anime/cache/anime-feature/cache',
      ['trending', { genreId: 7 }],
      'anime:carousel:feature:v7:trending:g7:yany-now',
      86400,
    ],
    [
      'animeFullCache',
      '@anime/cache/anime-full/cache',
      [5],
      'anime:full:v8:5',
      3600,
    ],
    [
      'animeListCache',
      '@anime/cache/anime-list/cache',
      [{ type: 'tv', page: 2 }],
      'anime:list:v6:{"page":2,"type":"tv"}',
      3600,
    ],
    [
      'animeListTotalCache',
      '@anime/cache/anime-list/cache',
      [{ type: 'tv', page: 2, limit: 24, sort: 'a', order: 'asc' }],
      'anime:list:v6:total:{"type":"tv"}',
      3600,
    ],
    [
      'animeListItemsCache',
      '@anime/cache/anime-list/cache',
      [{ type: 'tv', page: 2 }],
      'anime:list:v6:{"page":2,"type":"tv"}:items',
      86400,
    ],
    [
      'animeMediaCache',
      '@anime/cache/anime-media/cache',
      [5],
      'anime:media:v4:5',
      3600,
    ],
    [
      'animeRelatedCache',
      '@anime/cache/anime-related/cache',
      [5],
      'anime:related:5',
      3600,
    ],
    [
      'animeLandingCache',
      '@anime/cache/anime-landing/cache',
      ['all'],
      'anime:landing:v4:all',
      3600,
    ],
    [
      'animeSeasonFeatureCache',
      '@anime/cache/anime-landing/cache',
      ['fall-2026'],
      'anime:landing:feature:v4:fall-2026',
      3600,
    ],
    [
      'animeStudioNameCache',
      '@anime/cache/anime-landing/cache',
      [5],
      'anime:landing:studio:v4:5',
      86400,
    ],
    [
      'newsArticleCache',
      '@news/cache/news/cache',
      [5],
      'news:article:v3:5',
      3600,
    ],
    [
      'newsListCache',
      '@news/cache/news/cache',
      ['all'],
      'news:list:v3:all',
      1800,
    ],
    [
      'calendarWeekCache',
      '@anime/cache/calendar/cache',
      ['2026-12-21'],
      'anime:calendar:week:v3:2026-12-21',
      3600,
    ],
    [
      'calendarSeasonCache',
      '@anime/cache/calendar/cache',
      ['fall-2026'],
      'anime:calendar:season:v3:fall-2026',
      3600,
    ],
    [
      'calendarCountsCache',
      '@anime/cache/calendar/cache',
      ['2026'],
      'anime:calendar:counts:v3:2026',
      3600,
    ],
    [
      'mangaCalendarCache',
      '@manga/cache/manga-calendar/cache',
      ['week'],
      'manga:calendar:v3:week',
      3600,
    ],
    [
      'mangaLandingCache',
      '@manga/cache/manga-landing/cache',
      ['all'],
      'manga:landing:v4:all',
      86400,
    ],
    [
      'musicLandingCache',
      '@music/cache/music-landing/cache',
      ['fall-2026'],
      'music:landing:v2:fall-2026',
      86400,
    ],
    [
      'animeSourceMangaCache',
      '@anime/cache/anime-source-manga/cache',
      [5],
      'anime:source-manga:v3:5',
      86400,
    ],
    [
      'animeStaffCache',
      '@anime/cache/anime-staff/cache',
      [5],
      'anime:staff:v3:5',
      86400,
    ],
    [
      'animeTimelineCache',
      '@anime/cache/anime-timeline/cache',
      [5],
      'anime:timeline:v2:5',
      86400,
    ],
    [
      'animeDetailsCache',
      '@anime/cache/anime/cache',
      [5],
      'anime:details:v4:5',
      3600,
    ],
    [
      'mangaDetailCache',
      '@manga/cache/manga-detail/cache',
      [5],
      'manga:detail:v3:5',
      3600,
    ],
    [
      'mangaFullCache',
      '@manga/cache/manga-detail/cache',
      [5],
      'manga:full:v3:5',
      3600,
    ],
    [
      'mangaRelatedCache',
      '@manga/cache/manga-detail/cache',
      [5],
      'manga:related:v5:5',
      3600,
    ],
    [
      'mangaListCache',
      '@manga/cache/manga-list/cache',
      [{ page: 2 }],
      'manga:list:v7:{"page":2}',
      3600,
    ],
    [
      'mangaListItemsCache',
      '@manga/cache/manga-list/cache',
      [{ page: 2 }],
      'manga:list:v7:{"page":2}:items',
      86400,
    ],
    [
      'animeMusicCache',
      '@music/cache/anime-music',
      [5],
      'music:anime:v4:5',
      3600,
    ],
    [
      'artistDetailCache',
      '@music/cache/artist-detail/cache',
      [5],
      'music:artist-detail:detail:v12:5',
      3600,
    ],
    [
      'artistAnimeCache',
      '@music/cache/artist-detail/cache',
      [{ id: 5, page: 1 }],
      'music:artist-detail:anime:{"id":5,"page":1}',
      3600,
    ],
    [
      'artistSearchCache',
      '@music/cache/artist-search/cache',
      [{ q: 'a', page: 1 }],
      'music:artist-search:v6:{"page":1,"q":"a"}',
      3600,
    ],
    [
      'musicListCache',
      '@music/cache/music-list/cache',
      [{ q: 'a' }],
      'music:list:v8:{"q":"a"}',
      3600,
    ],
    [
      'musicListItemsCache',
      '@music/cache/music-list/cache',
      [{ q: 'a' }],
      'music:list:v8:{"q":"a"}:items',
      86400,
    ],
    [
      'musicSourcesCache',
      '@music/cache/music-sources/cache',
      [5],
      'music-src:5',
      86400,
    ],
    ['musicCache', '@music/cache/music/cache', [5], 'music:details:v4:5', 3600],
    [
      'descriptionLinksCache',
      '@people/cache/description-links/cache',
      ['character', 'abc123'],
      'rich-text:links:v1:character:abc123',
      86400,
    ],
    [
      'producerListCache',
      '@producer/cache/producer-cache/cache',
      [{ q: 'x', page: 1 }],
      'producer:list:{"page":1,"q":"x"}',
      86400,
    ],
    [
      'producerDetailsCache',
      '@producer/cache/producer-cache/cache',
      [5],
      'producer:details:5',
      86400,
    ],
    [
      'producerStudioPageCache',
      '@producer/cache/producer-cache/cache',
      [5],
      'producer:details:studio-page:v7:5',
      3600,
    ],
    [
      'producerMagazinePageCache',
      '@producer/cache/producer-cache/cache',
      [5],
      'producer:details:magazine-page:v7:5',
      3600,
    ],
    [
      'catalogStatsCache',
      '@search/cache/catalog-stats/cache',
      [],
      'search:catalog-stats:v1',
      86400,
    ],
    [
      'tvHomeCache',
      '@tv/cache/tv-home/cache',
      ['draw'],
      'tv:home:v1:draw',
      3600,
    ],
    [
      'homeShelvesCache',
      '@search/cache/home-shelves/cache',
      [3],
      'search:home-shelves:v1:3',
      3600,
    ],
    [
      'homeTrendingCache',
      '@search/cache/home-trending/cache',
      [],
      'search:home-trending:v8',
      86400,
    ],
    [
      'catalogSearchAllCache',
      '@search/cache/search-all/cache',
      [{ q: 'a' }],
      'search:all:v8:{"q":"a"}',
      3600,
    ],
    [
      'facetCountsCache',
      '@search/cache/search-facets/cache',
      ['anime'],
      'search:facet-counts:v2:anime',
      86400,
    ],
    [
      'popularGenresCache',
      '@search/cache/search-facets/popular-genres',
      [8],
      'search:popular-genres:v1:8',
      86400,
    ],
    [
      'searchPreviewCache',
      '@search/cache/search-preview/cache',
      [{ type: 'anime', id: 5 }],
      'search:preview:v7:anime:5',
      86400,
    ],
    [
      'searchStudiosCache',
      '@search/cache/search-producers/cache',
      [{ q: 'a' }],
      'producer:list:search:v7:studios:{"q":"a"}',
      86400,
    ],
    [
      'searchMagazinesCache',
      '@search/cache/search-producers/cache',
      [{ q: 'a' }],
      'producer:list:search:v7:magazines:{"q":"a"}',
      86400,
    ],
    [
      'searchTrendingCache',
      '@search/cache/search-trending/cache',
      [5],
      'search:trending:v1:5',
      3600,
    ],
    [
      'sitemapXmlCache',
      '@seo/cache/sitemap-cache/cache',
      ['main'],
      'seo:sitemap:v3:main',
      86400,
    ],
    [
      'sitemapLayoutCache',
      '@seo/cache/sitemap-cache/cache',
      ['anime'],
      'seo:sitemap:v3:layout:anime',
      86400,
    ],
    [
      'sitemapRowsCache',
      '@seo/cache/sitemap-cache/cache',
      ['anime'],
      'seo:sitemap:v3:rows:anime',
      86400,
    ],
    [
      'profileGalleryCache',
      '@user/cache/profile-gallery/cache',
      [],
      'user:gallery:v3',
      86400,
    ],
    [
      'userAppearanceCache',
      '@user/cache/user-appearance/cache',
      ['u1'],
      'user:appearance:v3:u1',
      3600,
    ],
    [
      'userProfileCache',
      '@user/cache/user-profile/cache',
      ['u1'],
      'user:profile:u1',
      3600,
    ],
  ] satisfies RowTuple[]
).map(([accessor, path, args, key, ttl]) => ({
  name: accessor,
  path,
  accessor,
  args,
  key,
  staleKey: `${key}:stale`,
  ttl,
  staleTtl: STALE_TTL,
}))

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
    expect(ROWS).toHaveLength(62)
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
      const { withPeopleCache } = await import('@people/cache/people-cache')
      const key = 'people:person:detail:{"id":5}'

      await withPeopleCache(key, ttl, async () => 'v')

      expect(writes()).toEqual([
        [key, ttl],
        [`${key}:stale`, STALE_TTL],
      ])
    }
  )
})
