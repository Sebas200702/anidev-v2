/**
 * Looks a readable chapter up by its number.
 *
 * @module domains/manga/repositories/manga-chapter/find-by-number
 */
import { db } from '@db/client'
import { mangaChapter, mangaChapterSource } from '@db/schemas/manga-chapter'
import { dbError } from '@shared/errors/db-errors'
import { and, asc, desc, eq, exists } from 'drizzle-orm'

/**
 * Finds the chapters with one number that have a source, in any language.
 *
 * @param mangaId - MyAnimeList id of the work
 * @param number - Chapter number
 * @returns One entry per language, English first; `[]` when none
 * @throws {InfraError} On database failure
 */
export const findByNumber = async (
  mangaId: number,
  number: number
): Promise<{ id: number; language: string }[]> => {
  try {
    return await db
      .select({ id: mangaChapter.id, language: mangaChapter.language })
      .from(mangaChapter)
      .where(
        and(
          eq(mangaChapter.mangaId, mangaId),
          eq(mangaChapter.number, String(number)),
          exists(
            db
              .select({ id: mangaChapterSource.chapterId })
              .from(mangaChapterSource)
              .where(eq(mangaChapterSource.chapterId, mangaChapter.id))
          )
        )
      )
      .orderBy(
        desc(eq(mangaChapter.language, 'en')),
        asc(mangaChapter.language)
      )
  } catch (error) {
    throw dbError('[FIND_MANGA_CHAPTER_NUMBER]', { mangaId, number }, error)
  }
}
