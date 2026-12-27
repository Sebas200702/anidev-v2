/**
 * Constants of the studio page and its tabs.
 *
 * @module domains/producer/utils/studio-page/constants
 */

/** First path segment of the studio page (`/studio/2/kyoto-animation`). */
export const STUDIO_PAGE_SECTION = 'studio'

/** Tabs of the studio page, in nav order; `overview` is the bare URL. */
export const STUDIO_PAGE_TABS = ['overview', 'anime', 'media'] as const

/** One tab id of the studio page. */
export type StudioPageTab = (typeof STUDIO_PAGE_TABS)[number]
