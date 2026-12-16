/**
 * Constants of the chapter-by-number resolver.
 *
 * @module domains/manga/utils/resolve-chapter-number/constants
 */

/** Longest wait for a source while the reader is opening a chapter. */
export const CHAPTER_RESOLVE_TIMEOUT_MS = 15_000

/** Pause between two looks at the stored chapters. */
export const CHAPTER_RESOLVE_INTERVAL_MS = 750
