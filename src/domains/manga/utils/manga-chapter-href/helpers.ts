/** Canonical detail URL of a manga. */
export const buildMangaHref = (malId: number, slug: string): string =>
  `/manga/${malId}/${slug}`

/** Short detail URL; `/manga/:malId` redirects to the canonical slug URL. */
export const buildMangaIdHref = (malId: number): string => `/manga/${malId}`

/** Reader URL of one chapter. */
export const buildChapterHref = (malId: number, chapterId: number): string =>
  `/manga/${malId}/chapter/${chapterId}`
