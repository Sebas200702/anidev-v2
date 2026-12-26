/**
 * Search card enrichment, preview and All-tab constants.
 *
 * @module domains/search/constants/cards
 * @remarks
 * Client scripts import this barrel, so nothing here may keep a server table
 * alive: a value read at module level (`ErrorCodes.X`, `CACHE_VERSIONS.x`)
 * ships the whole table even when the constant is unused.
 */
import type { ErrorCode } from '@shared/errors/codes'
import type { CATALOG_SEARCH_API_TYPES } from './catalog'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Cast role labels of a character search card, most prominent first. */
export const SEARCH_CARD_CAST_ROLES = [
  'Main',
  'Supporting',
  'Background',
] as const

/** Dub languages a character search card lists, in display order. */
export const SEARCH_CARD_VOICE_LANGUAGES = ['Japanese', 'English'] as const

/** Max voice actors listed on a character search card. */
export const SEARCH_CARD_VOICE_ACTOR_LIMIT = 2

/** What a staff search card mostly is: a voice actor or production staff. */
export const SEARCH_STAFF_KINDS = ['voice-actor', 'staff'] as const

/**
 * Cache-key scope of the studios / magazines searches (producer cache).
 * Bump it whenever the result order or shape changes (`v2`: ranked by match
 * closeness; `v3`: cards carry `imageUrl`).
 */
export const SEARCH_PRODUCERS_CACHE_SCOPE = /* @__PURE__ */ (() =>
  `search:v${CACHE_VERSIONS.searchProducers}`)()

/** Items of a quick-search preview strip (appearances, top songs, works…). */
export const SEARCH_PREVIEW_LIST_LIMIT = 3

/** Other songs of the same artist listed in a music preview. */
export const SEARCH_PREVIEW_MORE_BY_ARTIST_LIMIT = 2

/** Width in px of the hero cover of a music preview. */
export const SEARCH_PREVIEW_MUSIC_HERO_WIDTH = 320

/** Cast languages listed first in a character preview, in display order. */
export const SEARCH_PREVIEW_FIRST_LANGUAGES = ['Japanese', 'English'] as const

/** Statuses (lowercased) a magazine preview counts as still publishing. */
export const SEARCH_PREVIEW_PUBLISHING_STATUSES = [
  'currently_publishing',
  'releasing',
] as const

/** Statuses (lowercased) a magazine preview counts as finished. */
export const SEARCH_PREVIEW_FINISHED_STATUSES = ['finished'] as const

/** Statuses (lowercased) a magazine preview counts as on hiatus. */
export const SEARCH_PREVIEW_HIATUS_STATUSES = ['on_hiatus', 'hiatus'] as const

/** `anime_producer.role` of the works a studio preview lists. */
export const SEARCH_PREVIEW_STUDIO_ROLE = 'studio'

/** Alternative names matching this (kana / CJK) are a person's native name. */
export const SEARCH_PREVIEW_NATIVE_NAME_PATTERN = '[぀-ヿ㐀-鿿]'

/** `anime.source` values (`ILIKE`) that make an anime a manga adaptation. */
export const SEARCH_PREVIEW_MANGA_SOURCE_PATTERN = '%manga%'

/**
 * Catalogs `GET /api/search/all` searches at once. Each runs its page and
 * count queries in parallel (two pooled connections), so 4 keeps one All
 * request at 8 of the 10 pool connections.
 */
export const SEARCH_ALL_CONCURRENCY = 4

/** Cards per catalog of `GET /api/search/all` (the quick-search All tab). */
export const SEARCH_ALL_DEFAULT_LIMIT = 2

/** Largest `limit` of `GET /api/search/all`. */
export const SEARCH_ALL_MAX_LIMIT = 10

/** `localStorage` key of the filter groups the visitor folded. */
export const SEARCH_FILTERS_COLLAPSED_KEY = 'anidev:search-filters:collapsed'

/** A full calendar date (`YYYY-MM-DD`), the only birthday a card shows. */
export const SEARCH_CARD_ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** 404 code of a missing preview record, per catalog. */
export const SEARCH_PREVIEW_NOT_FOUND_CODES: Readonly<
  Record<(typeof CATALOG_SEARCH_API_TYPES)[number], ErrorCode>
> = {
  anime: 'ANIME_NOT_FOUND',
  manga: 'MANGA_NOT_FOUND',
  music: 'MUSIC_NOT_FOUND',
  characters: 'CHARACTER_NOT_FOUND',
  artists: 'MUSIC_NOT_FOUND',
  staff: 'PERSON_NOT_FOUND',
  studios: 'PRODUCER_NOT_FOUND',
  magazines: 'PRODUCER_NOT_FOUND',
}

/**
 * Published playlists fetched before the name-relevance re-rank of the
 * playlists section of `GET /api/search/all` (the section's `total` is capped
 * at this window).
 */
export const SEARCH_ALL_PLAYLISTS_WINDOW = 30
