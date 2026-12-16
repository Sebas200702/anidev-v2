/**
 * Types of the manga page helpers.
 *
 * @module domains/manga/utils/manga-page/types
 */
import type { MANGA_PAGE_TABS } from './constants'

/** One tab id of the manga page. */
export type MangaPageTab = (typeof MANGA_PAGE_TABS)[number]
