/**
 * Constants of the magazine page and its tabs.
 *
 * @module domains/producer/utils/magazine-page/constants
 */

/** First path segment of the magazine page (`/magazine/1209/shounen-jump`). */
export const MAGAZINE_PAGE_SECTION = 'magazine'

/** Tabs of the magazine page, in nav order; `overview` is the bare URL. */
export const MAGAZINE_PAGE_TABS = ['overview', 'series', 'media'] as const

/** One tab id of the magazine page. */
export type MagazinePageTab = (typeof MAGAZINE_PAGE_TABS)[number]
