/**
 * Display constants of the anime domain: statuses, cards and cast.
 *
 * @module domains/anime/constants/display
 */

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

/**
 * Most titles a franchise watch order lists.
 *
 * @remarks
 * Long-running franchises (yearly movies) can chain dozens of sequels; the
 * cap bounds the query and keeps the list scannable.
 */
export const WATCH_ORDER_MAX_ENTRIES = 60
