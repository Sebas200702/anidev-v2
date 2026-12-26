/**
 * Domain constants for characters and people.
 *
 * @module domains/people/constants
 */

/**
 * Normalized cast roles (the source mixes `MAIN` / `Main`, …). One convention
 * across the API: the stored casing (`Main`, `Supporting`, `Background`), the
 * same as `/api/anime/:id/characters` and the search character cards.
 */

import { CACHE_VERSIONS } from '@lib/cache/versions'
export const CAST_ROLES = ['Main', 'Supporting', 'Background'] as const

/** Media of a staff credit or a character appearance. */
export const PEOPLE_MEDIA = ['anime', 'manga'] as const

/** Minimum search length, so `ILIKE '%q%'` stays selective. */
export const PEOPLE_SEARCH_MIN_LENGTH = 2

/** Anime listed per voiced character in `/api/people/:id/voices`. */
export const VOICE_ROLE_ANIME_LIMIT = 3

/** Words of a character search matched against the name (any order). */
export const CHARACTER_SEARCH_MAX_TOKENS = 6

/**
 * Cache view of the character search. Bump it whenever the result order or
 * shape changes, so cached pages from the previous rule are never served.
 */
export const CHARACTER_SEARCH_CACHE_VIEW = `search:v${CACHE_VERSIONS.characterSearch}`

/**
 * Cache view of the character browse total (no query text): it depends only
 * on the `role` / `language` filters, so every page and sort shares it.
 */
export const CHARACTER_BROWSE_COUNT_CACHE_VIEW = `browse-count:v${CACHE_VERSIONS.characterBrowseCount}`

/**
 * Cache view of the person (staff) search. Bump it whenever the result order
 * or shape changes (`v2`: ranked by match closeness).
 */
export const PERSON_SEARCH_CACHE_VIEW = `search:v${CACHE_VERSIONS.personSearch}`

/**
 * First internal key of the legacy AniList-only characters
 * (`1000000000 + AniList id`). Many are unmerged twins of a MAL record, so
 * searches list them after the MAL record of the same match tier.
 */
export const SYNTHETIC_CHARACTER_ID_FLOOR = 1_000_000_000

/** Cast roles a character search can be filtered by (as stored in the DB). */
export const CHARACTER_SEARCH_ROLES = ['Main', 'Supporting'] as const

/** Orders of the character / staff search (`relevance` needs a query). */
export const PEOPLE_SEARCH_SORTS = ['relevance', 'favorites', 'name'] as const

/**
 * What a staff search can be narrowed to. Mirrors the staff search card
 * (`SEARCH_STAFF_KINDS`): a voice actor voices at least one character and
 * at least as many as their anime staff credits; everyone else is staff.
 */
export const PERSON_SEARCH_KINDS = ['voice-actor', 'staff'] as const

/**
 * Dub languages present in `character_voice_actor.language`, most frequent
 * first (top 10 of the catalog; Hebrew and rarer ones are left out).
 */
export const PEOPLE_DUB_LANGUAGES = [
  'Japanese',
  'English',
  'French',
  'Portuguese (BR)',
  'Spanish',
  'Italian',
  'German',
  'Korean',
  'Mandarin',
  'Hungarian',
] as const

/** Most dub languages one search can filter by. */
export const PEOPLE_SEARCH_MAX_LANGUAGES = 10

/** Earliest / latest birth decade of the staff search. */
export const PERSON_SEARCH_MIN_DECADE = 1900
export const PERSON_SEARCH_MAX_DECADE = 2020

/**
 * Page window that makes the character search score every candidate tier:
 * needed when the order is not the match tier (`favorites`, `name`).
 */
export const CHARACTER_SEARCH_FULL_WINDOW = 2_147_483_647

/** Tabs of the character page, in nav order; `overview` is the bare URL. */
export const CHARACTER_PAGE_TABS = [
  'overview',
  'appearances',
  'voices',
] as const

/** Tabs of the person (staff / voice actor) page, in nav order. */
export const PERSON_PAGE_TABS = ['overview', 'credits', 'roles'] as const

/** Tab rendered by the bare entity URL. */
export const DEFAULT_PEOPLE_TAB = 'overview'

/** Visible nav label of every people-page tab. */
export const PEOPLE_TAB_LABELS = {
  overview: 'Overview',
  appearances: 'Appearances',
  voices: 'Voice actors',
  credits: 'Credits',
  roles: 'Roles',
} as const

/** Works or roles listed per page on the full tabs. */
export const PEOPLE_PAGE_SIZE = 48

/** Items each overview section shows before linking to its tab. */
export const PEOPLE_OVERVIEW_LIMITS = {
  appearances: 5,
  voices: 5,
  roles: 5,
  credits: 8,
  positions: 8,
} as const

/**
 * Phones preview four cards (two rows of two, the board); a fifth is only
 * hidden where a "View all" link covers it.
 */
export const PHONE_PREVIEW_CLASS = 'max-md:[&>li:nth-child(n+5)]:hidden'

/** Slug used when a name has no letters or digits to build one from. */
export const PEOPLE_SLUG_FALLBACK = {
  character: 'character',
  person: 'person',
} as const

/**
 * Distinct catalog refs resolved per description. Refs beyond it stay
 * external links, which bounds the lookup of a hostile or huge text.
 */
export const MAX_DESCRIPTION_LINK_REFS = 200
