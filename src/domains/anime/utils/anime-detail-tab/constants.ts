/**
 * Constants of the anime detail-page tabs.
 *
 * @module domains/anime/utils/anime-detail-tab/constants
 */

/** Tabs of the detail page, in nav order; `overview` is the bare URL. */
export const ANIME_DETAIL_TABS = [
  'overview',
  'timeline',
  'episodes',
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
  timeline: 'Watch order',
  episodes: 'Episodes',
  characters: 'Characters',
  staff: 'Staff',
  music: 'Music',
  media: 'Media',
  related: 'Related',
} as const

/** Items each section shows on the Overview summary. */
export const OVERVIEW_SUMMARY_LIMITS = {
  characters: 4,
  staff: 4,
  music: 4,
  media: 9,
  related: 4,
} as const

/** Items a section keeps on phones, where the Overview shows fewer. */
export const OVERVIEW_PHONE_LIMITS = {
  characters: 4,
  related: 2,
  staff: 4,
} as const

/** Hides the list items past a phone limit (literal classes for Tailwind). */
export const PHONE_HIDE_CLASSES = {
  2: 'max-md:[&>li:nth-child(n+3)]:hidden',
  4: 'max-md:[&>li:nth-child(n+5)]:hidden',
} as const

/**
 * Card grid columns of the Related (`poster`) and Characters (`cast`)
 * sections, read against the section's container width. Summaries never
 * leave a short row: 6 posters fill 2, 3 or 6 columns; the cast shows 6
 * cards under 4 columns and all 8 at 4. `row` is a summary of four cards, in
 * one row or two by two. Full tabs auto-fill.
 */
export const DETAIL_CARD_GRID = {
  poster: {
    summary: 'grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-6',
    full: 'grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]',
  },
  row: {
    summary: 'grid-cols-2 @lg:grid-cols-4',
    full: 'grid-cols-2 @lg:grid-cols-4',
  },
  cast: {
    summary:
      'grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-4 @max-4xl:[&>li:nth-child(n+7)]:hidden',
    full: 'grid-cols-2 @md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]',
  },
} as const

/** Path prefix of the tab-panel partial route. */
export const ANIME_TAB_PARTIAL_PREFIX = '/partials/anime'

/** Dispatched on `document` after a tab panel is swapped in on the client. */
export const ANIME_TAB_SWAPPED_EVENT = 'anime:tab-swapped'
