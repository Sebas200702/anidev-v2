/**
 * Link builders and neighbour lookup for manga pages.
 *
 * @module domains/manga/utils/manga-chapter-href/helpers
 */
import type { MangaChapterItem } from '../../services/manga-chapters'

/** Canonical detail URL of a manga. */
export const buildMangaHref = (malId: number, slug: string): string =>
  `/manga/${malId}/${slug}`

/** Short detail URL; `/manga/:malId` redirects to the canonical slug URL. */
export const buildMangaIdHref = (malId: number): string => `/manga/${malId}`

/** Reader URL of one chapter. */
export const buildChapterHref = (malId: number, chapterId: number): string =>
  `/manga/${malId}/chapter/${chapterId}`

/**
 * Finds the chapters around one in a list sorted by number, newest first.
 *
 * @returns `previous` (lower number) and `next` (higher number) chapters
 */
export const findChapterNeighbours = (
  chapters: MangaChapterItem[],
  chapterId: number
): { previous?: MangaChapterItem; next?: MangaChapterItem } => {
  const index = chapters.findIndex((chapter) => chapter.id === chapterId)
  if (index === -1) return {}
  return { next: chapters[index - 1], previous: chapters[index + 1] }
}
