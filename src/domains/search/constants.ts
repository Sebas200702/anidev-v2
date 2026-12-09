/**
 * Search domain constants.
 *
 * @module domains/search/constants
 * @remarks
 * Defined here (not inline in logic files) and imported where used.
 */

/** Max search-history rows retained per user; older rows are pruned on record. */
export const SEARCH_HISTORY_PER_USER_CAP = 50

/**
 * `Cache-Control` for search-history responses: personalized and never shared,
 * so caches (browser or intermediary) must not store them.
 */
export const SEARCH_HISTORY_CACHE_CONTROL = 'private, no-store'

/** Catalogs `GET /api/search` can search, selected with `?type=`. */
export const CATALOG_SEARCH_TYPES = [
  'anime',
  'manga',
  'music',
  'characters',
] as const

/** Base path of the composed, indexable search URLs. */
export const SEARCH_PATH_PREFIX = '/search'

/**
 * Segment keys of a composed search URL, in canonical order. One state maps
 * to exactly one URL because {@link buildSearchPath} always emits this order.
 */
export const SEARCH_URL_KEYS = [
  'q',
  'genre',
  'status',
  'format',
  'producer',
  'year',
  'season',
  'score',
  'sort',
  'page',
] as const

/** Keys a non-anime catalog accepts (the API only filters anime). */
export const SEARCH_NON_ANIME_KEYS = ['q', 'page'] as const

/** Seasons accepted in `season-<value>` segments. */
export const SEARCH_SEASONS = ['winter', 'spring', 'summer', 'fall'] as const

/** Max values joined with `+` inside one facet segment. */
export const SEARCH_MAX_FACET_VALUES = 5

/** Max length of the free-text query (mirrors the API schema). */
export const SEARCH_QUERY_MAX_LENGTH = 100

/** Highest page a composed URL may address (mirrors the API schema). */
export const SEARCH_MAX_PAGE = 10_000

/**
 * Executions a free-text search needs before its composed URL is indexable.
 * Keeps one-off queries (typos, spam) out of the index.
 */
export const SEARCH_QUERY_MIN_RUNS = 2

/** Longest canonical path the stats counter stores (bounds row size). */
export const SEARCH_STATS_PATH_MAX_LENGTH = 300

/** Highest page of a composed search URL that may be indexed. */
export const SEARCH_MAX_INDEXED_PAGE = 5

/** Facet segments beyond this many make a composed URL `noindex`. */
export const SEARCH_MAX_INDEXED_FACETS = 3

/** Anime formats a `format-<slug>` segment may name (`anime.type` values). */
export const SEARCH_ANIME_FORMATS = [
  'TV',
  'Movie',
  'OVA',
  'ONA',
  'Special',
  'Music',
] as const

/** How long the genre vocabulary is memoized in-process (ms). */
export const SEARCH_GENRE_VOCABULARY_TTL_MS = 60 * 60 * 1000
