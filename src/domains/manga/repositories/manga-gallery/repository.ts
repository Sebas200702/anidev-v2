/**
 * Data access for the media gallery of a printed work.
 *
 * @module domains/manga/repositories/manga-gallery/repository
 * @remarks
 * Only says which images exist; the files are served by `/media`. Plain
 * covers of `manga_media` are left out: they repeat the hero cover or a
 * volume cover, with no volume to tell whether one is a spoiler.
 */
import { db } from '@db/client'
import { mangaMedia } from '@db/schemas/manga-media'
import { mangaVolumeInfo } from '@db/schemas/manga-volume-info'
import { dbError } from '@shared/errors/db-errors'
import { and, asc, eq, isNotNull } from 'drizzle-orm'
import type { MangaGalleryRows } from './types'

export const mangaGalleryRepository = {
  /**
   * Lists the volume covers of a work and whether it has a banner.
   *
   * @param mangaId - MyAnimeList id of the work
   * @throws {InfraError} On database failure
   */
  async getGallery(mangaId: number): Promise<MangaGalleryRows> {
    try {
      const [volumes, banners] = await Promise.all([
        db
          .select({ volume: mangaVolumeInfo.volume })
          .from(mangaVolumeInfo)
          .where(
            and(
              eq(mangaVolumeInfo.mangaId, mangaId),
              isNotNull(mangaVolumeInfo.coverUrl)
            )
          )
          .orderBy(asc(mangaVolumeInfo.volume)),
        db
          .select({ id: mangaMedia.id })
          .from(mangaMedia)
          .where(
            and(
              eq(mangaMedia.mangaId, mangaId),
              eq(mangaMedia.mediaType, 'banner')
            )
          )
          .limit(1),
      ])
      return {
        volumes: volumes.map(({ volume }) => volume),
        hasBanner: banners.length > 0,
      }
    } catch (error) {
      throw dbError('[GET_MANGA_GALLERY]', { mangaId }, error)
    }
  },
}
