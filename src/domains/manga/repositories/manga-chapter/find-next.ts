/**
 * Looks up the chapter that follows a stored one, in the same language.
 *
 * @module domains/manga/repositories/manga-chapter/find-next
 */
import { db } from '@db/client'
import { mangaChapter, mangaChapterSource } from '@db/schemas/manga-chapter'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq, exists, gt } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/**
 * Finds the next readable chapter after `chapterId` in its own language.
 *
 * @param mangaId - MyAnimeList id of the work
 * @param chapterId - `manga_chapter.id` of the chapter just read
 * @returns The chapter with the next higher number that has a source;
 * `undefined` for the last one or an unknown chapter
 * @throws {InfraError} On database failure
 */
export const findNext = async (
  mangaId: number,
  chapterId: number
): Promise<{ id: number; number: string } | undefined> => {
  return wrapDb(
    '[FIND_NEXT_MANGA_CHAPTER]',
    { mangaId, chapterId },
    async () => {
      const current = alias(mangaChapter, 'current_chapter')
      const [next] = await db
        .select({ id: mangaChapter.id, number: mangaChapter.number })
        .from(mangaChapter)
        .innerJoin(
          current,
          and(
            eq(current.id, chapterId),
            eq(current.mangaId, mangaId),
            eq(current.language, mangaChapter.language),
            gt(mangaChapter.number, current.number)
          )
        )
        .where(
          and(
            eq(mangaChapter.mangaId, mangaId),
            exists(
              db
                .select({ id: mangaChapterSource.chapterId })
                .from(mangaChapterSource)
                .where(eq(mangaChapterSource.chapterId, mangaChapter.id))
            )
          )
        )
        .orderBy(asc(mangaChapter.number))
        .limit(1)
      return next
    }
  )
}
