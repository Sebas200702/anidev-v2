/**
 * Constants of the manga page and its tabs.
 *
 * @module domains/manga/utils/manga-page/constants
 */

/** First path segment of the manga page (`/manga/2/berserk`). */
export const MANGA_PAGE_SECTION = 'manga'

/** Tabs of the manga page, in nav order; `overview` is the bare URL. */
export const MANGA_PAGE_TABS = [
  'overview',
  'reading-order',
  'chapters',
  'media',
  'characters',
  'staff',
  'related',
] as const

/** Visible nav label per tab. */
export const MANGA_PAGE_TAB_LABELS = {
  overview: 'Overview',
  'reading-order': 'Reading order',
  chapters: 'Chapters',
  media: 'Media',
  characters: 'Characters',
  staff: 'Staff',
  related: 'Related',
} as const

/** Items each section shows on the Overview summary. */
export const MANGA_OVERVIEW_LIMITS = {
  characters: 6,
  staff: 6,
  related: 6,
} as const

/** `manga_producer.role` of a serialization magazine. */
export const SERIALIZATION_ROLE = 'serialization'
