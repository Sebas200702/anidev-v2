/**
 * Data access for the batch-ingested metadata catalog of a printed work.
 *
 * @module domains/manga/repositories/manga-catalog/repository
 * @remarks Read-only: the scraper source `mangaMetadata` writes these tables.
 */
import { db } from '@db/client'
import { mangaChapterInfo } from '@db/schemas/manga-chapter-info'
import { mangaPublicationInfo } from '@db/schemas/manga-publication-info'
import { dbError } from '@shared/errors/db-errors'
import { asc, eq } from 'drizzle-orm'
import type { MangaCatalogChapterRow, MangaPublicationRow } from './types'

/** Repository for `manga_chapter_info` and `manga_publication_info`. */
export const mangaCatalogRepository = {
  /**
   * Loads the chapter catalog of a work.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns Catalog rows by chapter number ascending; `[]` when not ingested
   * @throws {InfraError} On database failure
   */
  async getChapters(mangaId: number): Promise<MangaCatalogChapterRow[]> {
    try {
      return await db
        .select({
          number: mangaChapterInfo.number,
          volume: mangaChapterInfo.volume,
          title: mangaChapterInfo.title,
          titleNative: mangaChapterInfo.titleNative,
          publishedAt: mangaChapterInfo.publishedAt,
          publishedOfficial: mangaChapterInfo.publishedOfficial,
        })
        .from(mangaChapterInfo)
        .where(eq(mangaChapterInfo.mangaId, mangaId))
        .orderBy(asc(mangaChapterInfo.number))
    } catch (error) {
      throw dbError('[GET_MANGA_CHAPTER_CATALOG]', { mangaId }, error)
    }
  },

  /**
   * Loads the publication facts of a work.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns The facts, or `undefined` when not ingested yet
   * @throws {InfraError} On database failure
   */
  async getPublication(
    mangaId: number
  ): Promise<MangaPublicationRow | undefined> {
    try {
      const [row] = await db
        .select({
          latestChapter: mangaPublicationInfo.latestChapter,
          latestChapterAt: mangaPublicationInfo.latestChapterAt,
          finalVolume: mangaPublicationInfo.finalVolume,
          totalChapters: mangaPublicationInfo.totalChapters,
          licensed: mangaPublicationInfo.licensed,
          scanlationCompleted: mangaPublicationInfo.scanlationCompleted,
          animeStart: mangaPublicationInfo.animeStart,
          animeEnd: mangaPublicationInfo.animeEnd,
          publishers: mangaPublicationInfo.publishers,
          magazines: mangaPublicationInfo.magazines,
        })
        .from(mangaPublicationInfo)
        .where(eq(mangaPublicationInfo.mangaId, mangaId))
        .limit(1)
      return row
    } catch (error) {
      throw dbError('[GET_MANGA_PUBLICATION]', { mangaId }, error)
    }
  },
}
