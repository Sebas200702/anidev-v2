/**
 * URL builders for manga detail and chapter pages.
 *
 * @module domains/manga/utils/manga-chapter-href/helpers
 */
/** Canonical detail URL of a manga. */
export const buildMangaHref = (malId: number, slug: string): string =>
  `/manga/${malId}/${slug}`

/** Reader URL of one chapter (stored id, or `n12` for a catalog one). */
export const buildChapterHref = (
  malId: number,
  chapterId: number | string
): string => `/manga/${malId}/chapter/${chapterId}`
