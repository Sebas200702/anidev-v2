/** Canonical detail URL of a manga. */
export const buildMangaHref = (malId: number, slug: string): string =>
  `/manga/${malId}/${slug}`

/** Reader URL of one chapter. */
export const buildChapterHref = (malId: number, chapterId: number): string =>
  `/manga/${malId}/chapter/${chapterId}`
