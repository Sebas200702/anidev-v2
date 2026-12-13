/**
 * Constants of the fixture manga source.
 *
 * @module domains/player/manga-sources/fixture/constants
 */

/** Source id stored in {@link MangaPayload.sourceId}. */
export const FIXTURE_MANGA_SOURCE_ID = 'fixture'

/** Pages of every fixture chapter unless overridden. */
export const FIXTURE_PAGE_COUNT = 8

/** Chapters per language in the default fixture library. */
export const FIXTURE_CHAPTER_COUNT = 3

/** Page size of regular fixture pages. */
export const FIXTURE_PAGE_SIZE = { width: 800, height: 1200 } as const

/** Page size of the wide (double-spread) fixture pages. */
export const FIXTURE_WIDE_PAGE_SIZE = { width: 1600, height: 1200 } as const
