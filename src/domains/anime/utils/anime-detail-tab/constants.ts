/**
 * Constants of the anime detail-page tabs.
 *
 * @module domains/anime/utils/anime-detail-tab/constants
 */

/** Tabs of the detail page, in nav order; `overview` is the bare URL. */
export const ANIME_DETAIL_TABS = [
  'overview',
  'characters',
  'staff',
  'music',
  'media',
  'related',
] as const

/** Tab rendered by `/anime/:malId/:slug` (no tab segment). */
export const DEFAULT_ANIME_DETAIL_TAB = 'overview'

/** Visible nav label per tab. */
export const ANIME_DETAIL_TAB_LABELS = {
  overview: 'Overview',
  characters: 'Characters',
  staff: 'Staff',
  music: 'Music',
  media: 'Media',
  related: 'Related',
} as const

/** Items each section shows on the Overview summary. */
export const OVERVIEW_SUMMARY_LIMITS = {
  characters: 6,
  staff: 6,
  music: 4,
  media: 9,
  related: 4,
} as const

/** Path prefix of the tab-panel partial route. */
export const ANIME_TAB_PARTIAL_PREFIX = '/partials/anime'

/** Dispatched on `document` after a tab panel is swapped in on the client. */
export const ANIME_TAB_SWAPPED_EVENT = 'anime:tab-swapped'
