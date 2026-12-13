/**
 * Copy helpers of the chapter title block.
 *
 * @module domains/manga/components/chapter-title-block/helpers
 */

/**
 * Eyebrow line above the manga title, e.g. `Manga · Chapter 118 of 147`.
 *
 * @param chapterNumber - Number of the chapter being read
 * @param totalChapters - Chapters in the list; omitted from the line when unknown
 */
export const buildChapterEyebrow = (
  chapterNumber: number,
  totalChapters?: number
): string => {
  const total = totalChapters && totalChapters > 0 ? ` of ${totalChapters}` : ''
  return `Manga · Chapter ${chapterNumber}${total}`
}
