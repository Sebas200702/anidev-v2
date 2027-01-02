/**
 * Data access for the batch-ingested metadata catalog of a printed work.
 *
 * @module domains/manga/repositories/manga-catalog/repository
 * @remarks Read-only: the scraper source `mangaMetadata` writes these tables.
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { mangaChapterInfo } from '@db/schemas/manga-chapter-info'
import { mangaPublicationInfo } from '@db/schemas/manga-publication-info'
import { mangaVolumeInfo } from '@db/schemas/manga-volume-info'
import { wrapDb } from '@shared/errors/db-errors'
import { asc, eq } from 'drizzle-orm'
import { getChapterVolumes } from './chapter-volumes'
import type { MangaWorkLength } from '@manga/utils/manga-work-length'
import type {
  MangaCatalogChapterRow,
  MangaPublicationRow,
  MangaVolumeCoverRow,
} from '@manga/types/manga-catalog-repository-types'

/** Repository for the chapter, volume and publication catalog tables. */
export const mangaCatalogRepository = {
  getChapterVolumes,

  /**
   * Loads the chapter catalog of a work.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns Catalog rows by chapter number ascending; `[]` when not ingested
   * @throws {InfraError} On database failure
   */
  async getChapters(mangaId: number): Promise<MangaCatalogChapterRow[]> {
    return wrapDb('[GET_MANGA_CHAPTER_CATALOG]', { mangaId }, async () => {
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
    })
  },

  /**
   * Loads the status and chapter total of a work.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns `undefined` when the work is unknown
   * @throws {InfraError} On database failure
   */
  async getWorkLength(mangaId: number): Promise<MangaWorkLength | undefined> {
    return wrapDb('[GET_MANGA_WORK_LENGTH]', { mangaId }, async () => {
      const [row] = await db
        .select({
          status: manga.status,
          type: manga.type,
          chapters: manga.chapters,
        })
        .from(manga)
        .where(eq(manga.malId, mangaId))
        .limit(1)
      return row
    })
  },

  /**
   * Loads the volumes of a work that have a cover.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns Volumes ascending; `[]` when not ingested
   * @throws {InfraError} On database failure
   */
  async getVolumeCovers(mangaId: number): Promise<MangaVolumeCoverRow[]> {
    return wrapDb('[GET_MANGA_VOLUME_COVERS]', { mangaId }, async () => {
      const rows = await db
        .select({
          volume: mangaVolumeInfo.volume,
          coverUrl: mangaVolumeInfo.coverUrl,
        })
        .from(mangaVolumeInfo)
        .where(eq(mangaVolumeInfo.mangaId, mangaId))
        .orderBy(asc(mangaVolumeInfo.volume))
      return rows.flatMap(({ volume, coverUrl }) =>
        coverUrl ? [{ volume, coverUrl }] : []
      )
    })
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
    return wrapDb('[GET_MANGA_PUBLICATION]', { mangaId }, async () => {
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
    })
  },
}
