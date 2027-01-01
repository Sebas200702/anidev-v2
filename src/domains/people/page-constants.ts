/**
 * Tabs, page sizes and previews of the character and person pages. Read
 * through `@people/constants`.
 *
 * @module domains/people/page-constants
 */

/** Tabs of the character page, in nav order; `overview` is the bare URL. */
export const CHARACTER_PAGE_TABS = [
  'overview',
  'appearances',
  'voices',
  'media',
] as const

/** Tabs of the person (staff / voice actor) page, in nav order. */
export const PERSON_PAGE_TABS = [
  'overview',
  'credits',
  'roles',
  'media',
] as const

/** Tab rendered by the bare entity URL. */
export const DEFAULT_PEOPLE_TAB = 'overview'

/** Visible nav label of every people-page tab. */
export const PEOPLE_TAB_LABELS = {
  overview: 'Overview',
  appearances: 'Appearances',
  voices: 'Voice actors',
  credits: 'Credits',
  roles: 'Roles',
  media: 'Media',
} as const

/** Works or roles listed per page on the full tabs. */
export const PEOPLE_PAGE_SIZE = 24

/** Items each overview section shows before linking to its tab. */
export const PEOPLE_OVERVIEW_LIMITS = {
  appearances: 8,
  voices: 8,
  roles: 8,
  credits: 8,
  positions: 8,
  media: 9,
} as const

/** Images phones keep of the Overview gallery, as on anime. */
export const PEOPLE_MEDIA_PHONE_LIMIT = 4

/** A single image is already the hero portrait: preview from two up. */
export const PEOPLE_MEDIA_PREVIEW_MIN = 2

/**
 * Phones preview four cards (two rows of two, the board); the rest are only
 * hidden where a "View all" link covers it.
 */
export const PHONE_PREVIEW_CLASS = 'max-md:[&>li:nth-child(n+5)]:hidden'
