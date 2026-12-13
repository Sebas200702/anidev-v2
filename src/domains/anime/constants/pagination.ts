/**
 * Pagination bounds of the anime detail sub-resources.
 *
 * @module domains/anime/constants/pagination
 */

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

/**
 * Episodes loaded for the detail page: one catalog page at the service
 * maximum. The Episodes tab lists them all; longer series reach the rest
 * through the watch page's own episode window.
 */
export const ANIME_DETAIL_EPISODES_LIMIT = 100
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
