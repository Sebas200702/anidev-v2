/**
 * Volume of every catalog chapter of several works.
 *
 * @module domains/manga/repositories/manga-catalog/chapter-volumes
 */
import { db } from '@db/client'
import { mangaChapterInfo } from '@db/schemas/manga-chapter-info'
import { wrapDb } from '@shared/errors/db-errors'
import { asc, inArray } from 'drizzle-orm'

/**
 * @param mangaIds - MyAnimeList ids of the works
 * @returns Rows by chapter number ascending; `[]` for no ids
 * @throws {InfraError} On database failure
 */
export const getChapterVolumes = async (
  mangaIds: readonly number[]
): Promise<{ mangaId: number; number: string; volume: string | null }[]> => {
  if (mangaIds.length === 0) return []
  return wrapDb('[GET_MANGA_CHAPTER_VOLUMES]', { mangaIds }, async () => {
    return await db
      .select({
        mangaId: mangaChapterInfo.mangaId,
        number: mangaChapterInfo.number,
        volume: mangaChapterInfo.volume,
      })
      .from(mangaChapterInfo)
      .where(inArray(mangaChapterInfo.mangaId, [...mangaIds]))
      .orderBy(asc(mangaChapterInfo.number))
  })
}
