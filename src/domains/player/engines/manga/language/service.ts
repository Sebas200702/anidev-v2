/**
 * Language switch: finds the same chapter number in another language.
 *
 * @module domains/player/engines/manga/language/service
 */
import type { ChapterRef, MangaPage, MangaSource } from '@player/manga-sources'
import { findSameNumber } from './util'

/** Result of a successful language switch. */
export interface LanguageSwitch {
  ref: ChapterRef
  pages: MangaPage[]
}

/**
 * Resolves the chapter with the same number as `from` in `language`.
 *
 * @returns The new chapter and its pages, or `null` when the language has no
 * such chapter or nothing readable (the reader then stays where it is)
 */
export const resolveLanguageSwitch = async (
  source: MangaSource,
  from: ChapterRef,
  language: string,
  signal?: AbortSignal
): Promise<LanguageSwitch | null> => {
  const listed = await source.listChapters(from.mangaId, from.language)
  const current = listed.find((chapter) => chapter.chapterId === from.chapterId)
  if (!current) return null
  const match = findSameNumber(
    await source.listChapters(from.mangaId, language),
    current.number
  )
  if (!match) return null
  const ref = { mangaId: from.mangaId, chapterId: match.chapterId, language }
  const pages = await source.getPages(ref, signal)
  return pages.length > 0 ? { ref, pages } : null
}
