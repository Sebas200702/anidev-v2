/**
 * Cache-Control choice for the manga detail page.
 *
 * @module domains/manga/utils/resolve-manga-page/cache-control
 */

import type { MangaChaptersState } from '@manga/services/manga-chapters'

/**
 * A page rendered in the "searching for chapters" state must not be edge
 * cached (the anonymous HTML cache would keep it for an hour).
 */
export const MANGA_SEARCHING_CACHE_CONTROL = 'private, no-store'

/**
 * @param state - Chapters state the page renders
 * @returns The `Cache-Control` to set, or `undefined` to keep the default
 */
export const chaptersCacheControl = (
  state: MangaChaptersState
): string | undefined =>
  state.refreshing ? MANGA_SEARCHING_CACHE_CONTROL : undefined
