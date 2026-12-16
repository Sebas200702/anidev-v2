/**
 * Catalog search constants of the anime domain.
 *
 * @module domains/anime/constants/search
 */
import { INT32_MAX } from '@shared/schemas/constants'

/**
 * MAL age ratings excluded by the `safe` parental variant.
 *
 * @remarks
 * Confirm/extend against live `anime.rating` values (e.g. `R+ - Mild Nudity`)
 * before enabling an opt-in `full` variant.
 */
export const ADULT_RATINGS = ['Rx - Hentai'] as const

/** Genres that make an anime adult for `safe`, whatever its rating. */
export const ADULT_GENRES = ['Hentai'] as const

/**
 * Genres that make an anime adult for `safe` only while its rating is unknown
 * (NULL); a rated title with these genres (e.g. `R+`) stays visible.
 */
export const ADULT_GENRES_WHEN_UNRATED = ['Erotica'] as const

/**
 * Select-list alias for the relevance ranking column. `SELECT DISTINCT` requires
 * ORDER BY expressions to be in the select list, so the repository selects the
 * similarity as this alias and the sort orders by it.
 */
export const RELEVANCE_RANK_ALIAS = 'sim_rank'

/** Select-list alias of the best match tier across the titles (relevance). */
export const RELEVANCE_TIER_ALIAS = 'match_tier'

/** Select-list alias of the canonical title length (relevance tie-break). */
export const RELEVANCE_LENGTH_ALIAS = 'title_length'

/** Roles a producer can be credited with on an anime (`anime_producer.role`). */
export const ANIME_PRODUCER_ROLES = ['studio', 'producer', 'licensor'] as const

/** Comma-separated list of positive MAL ids (`producer=14,43`). */
export const PRODUCER_IDS_PATTERN = /^[1-9]\d{0,9}(,[1-9]\d{0,9})*$/

/** Years past the current one still accepted by the `year` filter (announced seasons). */
export const MAX_UPCOMING_YEARS = 5

/** Largest producer id the `integer` column accepts. */
export const PRODUCER_ID_MAX = INT32_MAX

/** True when every id in a comma list (`14,43`) fits the int32 cap. */
export const isProducerIdsInRange = (value: string): boolean =>
  value.split(',').every((id) => Number(id) <= PRODUCER_ID_MAX)

/** Whitelisted sort fields for the anime list/search query. */
export const animeSortFields = [
  'score',
  'year',
  'title',
  'popularity',
  'relevance',
] as const

/**
 * Query fields that mark a request as a real *search* (vs. plain pagination).
 *
 * @remarks
 * Used to decide whether `GET /api/anime` records a best-effort search-history
 * entry for the authenticated user. `page`/`limit`/`sort`/`order` alone are
 * browsing, not a search, so they are excluded.
 */
export const ANIME_SEARCH_INTENT_KEYS = [
  'query',
  'genre',
  'status',
  'rating',
  'year',
  'type',
  'season',
  'scoreMin',
  'scoreMax',
  'producer',
  'producerRole',
] as const

/** Longest free-text filter value (`query`, `season`, one facet value). */
export const FILTER_TEXT_MAX_LENGTH = 100

/** Most values a repeated or comma-joined facet may carry (`genre`…). */
export const FILTER_FACET_MAX_ITEMS = 10
