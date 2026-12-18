/**
 * Chapter number of a queued chapter.
 *
 * @module domains/player/engines/manga/progress/chapter-number
 * @remarks
 * The queue item only carries the number in its label (`Ch. 12`, decimals
 * allowed); it is read back from there.
 */

/** Number in a `Ch. N` label, or `null` when absent. */
export const parseChapterNumber = (label?: string): number | null => {
  const match = /^Ch\.?\s*(\d+(?:\.\d+)?)/i.exec(label ?? '')
  return match ? Number(match[1]) : null
}
