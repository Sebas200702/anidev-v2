/**
 * @module domains/media/repositories/manga-media/repository
 * @remarks Database access for printed-media assets stored in the `mangaMedia` table.
 */
import { db } from '@db/client'
import { mangaMedia } from '@db/schemas/manga-media'
import { mangaVolumeInfo } from '@db/schemas/manga-volume-info'
import { dbError } from '@shared/errors/db-errors'
import type { MediaAsset } from '@media/types/media-types'
import { and, asc, eq, isNotNull } from 'drizzle-orm'

/**
 * Reads media assets linked to printed-media (manga) records.
 *
 * @remarks All queries return {@link MediaAsset} rows consumed by
 * {@link resolveMediaAssets} during semantic path resolution. Failures are
 * wrapped in {@link dbError}.
 */
export const mangaMediaRepository = {
  /**
   * Loads the media assets of a work.
   *
   * @param mangaId - MyAnimeList id of the work
   * @returns All {@link MediaAsset} rows for the work
   * @throws {DbError} When the database query fails
   */
  async getMediaByMangaId(mangaId: number): Promise<MediaAsset[]> {
    try {
      return await db
        .select()
        .from(mangaMedia)
        .where(eq(mangaMedia.mangaId, mangaId))
        // `priority` manda: la variante preferida queda primero.
        .orderBy(asc(mangaMedia.priority), asc(mangaMedia.id))
    } catch (error) {
      throw dbError('[GET_MEDIA_BY_MANGA_ID]', { mangaId }, error)
    }
  },

  /**
   * Loads the media assets of a work filtered by type.
   *
   * @param mangaId - MyAnimeList id of the work
   * @param mediaType - Asset category (`cover`, `banner`, …)
   * @returns The matching {@link MediaAsset} rows
   * @throws {DbError} When the database query fails
   */
  async getMediaByEntityAndType({
    mangaId,
    mediaType,
  }: {
    mangaId: number
    mediaType: string
  }): Promise<MediaAsset[]> {
    try {
      return await db
        .select()
        .from(mangaMedia)
        .where(
          and(
            eq(mangaMedia.mangaId, mangaId),
            eq(mangaMedia.mediaType, mediaType)
          )
        )
        .orderBy(asc(mangaMedia.priority), asc(mangaMedia.id))
    } catch (error) {
      throw dbError('[GET_MANGA_MEDIA_BY_TYPE]', { mangaId, mediaType }, error)
    }
  },

  /**
   * Loads the cover of one collected volume (`manga_volume_info`).
   *
   * @param mangaId - MyAnimeList id of the work
   * @param volume - Volume number
   * @returns One `volume` {@link MediaAsset}, or `[]` when no cover is stored
   * @throws {DbError} When the database query fails
   */
  async getVolumeCover(mangaId: number, volume: number): Promise<MediaAsset[]> {
    try {
      const rows = await db
        .select({ id: mangaVolumeInfo.id, src: mangaVolumeInfo.coverUrl })
        .from(mangaVolumeInfo)
        .where(
          and(
            eq(mangaVolumeInfo.mangaId, mangaId),
            eq(mangaVolumeInfo.volume, String(volume)),
            isNotNull(mangaVolumeInfo.coverUrl)
          )
        )
        .limit(1)
      return rows.flatMap(({ id, src }) =>
        src ? [{ id, mediaType: 'volume', src, size: 'default' }] : []
      )
    } catch (error) {
      throw dbError('[GET_MANGA_VOLUME_COVER]', { mangaId, volume }, error)
    }
  },
}
