/**
 * Anime domain constants.
 *
 * @module domains/anime/constants
 * @remarks
 * Shared constant values for anime catalog search. Defined here (not inline in
 * logic files) and imported where used.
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
export const animeSortFields = ['score', 'year', 'title', 'relevance'] as const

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

/**
 * Media assets a home-carousel slide cannot render without.
 *
 * @remarks
 * The slide is built from a banner plus the title's clear logo, so an anime
 * missing either one is not eligible.
 *
 * @see {@link animeCarouselRepository.getTopPopularWithMedia}
 */
export const CAROUSEL_REQUIRED_MEDIA_TYPES = ['banner', 'clearlogo'] as const

/** How many slides the home carousel shows. */
export const CAROUSEL_SLIDE_LIMIT = 6

/**
 * Media source preference when an anime has the same asset from several
 * providers (first match wins).
 */
export const CAROUSEL_SOURCE_PRIORITY = ['anilist', 'kitsu', 'thetvdb'] as const

/**
 * MAL airing statuses, in lifecycle order.
 *
 * @remarks
 * Used by the showcase to offer every status a card can render, including the
 * ones no seeded row happens to have.
 *
 * @see {@link getStatusColor}
 */
export const ANIME_STATUSES = [
  'Currently Airing',
  'Finished Airing',
  'Not yet aired',
] as const

/** How many cards the showcase scans when resolving `?id=` for a card demo. */
export const SHOWCASE_CARD_SEARCH_LIMIT = 24

/**
 * Pagination bounds for `GET /api/anime/:malId/episodes`.
 *
 * @remarks
 * Long series exceed 3 000 episodes, so the list is always paginated; the
 * default page matches a 4/6/8-column grid.
 */
export const EPISODE_PAGE_DEFAULT_LIMIT = 24
export const EPISODE_PAGE_MAX_LIMIT = 100
export const EPISODE_MAX_PAGE = 10_000

/**
 * Pagination bounds for `GET /api/anime/:malId/media`.
 *
 * @remarks
 * An anime holds a few dozen assets at most, so the page is sliced in memory
 * from the cached full list; the bounds only cap the request.
 */
/**
 * Media items loaded for the detail page: the whole gallery. The Media tab
 * shows every asset and the Overview summary picks from all of them; the
 * largest anime holds 263 assets, so this only guards against runaway data.
 */
export const ANIME_DETAIL_MEDIA_LIMIT = 1_000
export const ANIME_MEDIA_PAGE_DEFAULT_LIMIT = 24
export const ANIME_MEDIA_PAGE_MAX_LIMIT = 100
export const ANIME_MEDIA_MAX_PAGE = 1_000

/** Longest accepted `?type=` filter for anime media (e.g. `banner`). */
export const ANIME_MEDIA_TYPE_MAX_LENGTH = 32

/**
 * Pagination bounds for `GET /api/anime/:malId/music`.
 *
 * @remarks
 * An anime has a handful of openings and endings, so the page is sliced in
 * memory from the cached full list; the bounds only cap the request.
 */
export const ANIME_MUSIC_PAGE_DEFAULT_LIMIT = 24
export const ANIME_MUSIC_PAGE_MAX_LIMIT = 100
export const ANIME_MUSIC_MAX_PAGE = 1_000

/** Accepted `?type=` filters for anime music (theme kinds). */
export const ANIME_MUSIC_TYPES = ['opening', 'ending'] as const

/**
 * Prefix of the provisional character names the scraper writes while a
 * character still lacks its real name (`Personaje <id>`).
 *
 * @remarks
 * The promotion step should replace them; cast queries also drop them so a
 * placeholder never reaches the app.
 */
export const PROVISIONAL_CHARACTER_NAME_PREFIX = 'Personaje '

/**
 * Highest MAL rank an AnimeCard shows as a `#N` badge: a top-100 rank is a
 * signal, a long-tail one (`#8 412`) is noise.
 */
export const ANIME_CARD_RANK_BADGE_MAX = 100
