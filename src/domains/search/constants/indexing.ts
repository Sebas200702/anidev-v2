/**
 * Indexing, query-stats and trending-search constants.
 *
 * @module domains/search/constants/indexing
 */
/**
 * Executions a free-text search needs before its composed URL is indexable.
 * Keeps one-off queries (typos, spam) out of the index.
 */
export const SEARCH_QUERY_MIN_RUNS = 2

/** Days of search activity the trending list looks back over. */
export const TRENDING_SEARCH_WINDOW_DAYS = 7

/** Trending searches returned when `limit` is omitted. */
export const TRENDING_SEARCH_DEFAULT_LIMIT = 8

/** Largest `limit` the trending endpoint accepts. */
export const TRENDING_SEARCH_MAX_LIMIT = 12

/**
 * Counter rows read per requested trending entry: faceted or text-less
 * searches are dropped after the read, so a few extra keep the list full.
 */
export const TRENDING_SEARCH_SCAN_FACTOR = 3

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

/** Milliseconds in one day (the trending window is counted in days). */
export const SEARCH_DAY_MS = 86_400_000
