/**
 * Volume covers of a manga: the thumbnail of every chapter of that volume.
 *
 * @module domains/media/services/resolve-media-assets/manga-volume
 */
import { mangaMediaRepository } from '@media/repositories/manga-media'
import { MediaType } from '@media/types/media-types'
import type { MediaAsset } from '@media/types/media-types'

/**
 * The cover of volume `volume`, else the work's covers (a chapter not yet
 * collected, or a volume without stored art, shows the manga cover).
 *
 * @param mangaId - MyAnimeList id of the work
 * @param volume - Volume number from the path index segment
 * @returns The volume cover first when stored, else the manga covers
 * @throws {DbError} When a database query fails
 */
export const resolveMangaVolumeCover = async (
  mangaId: number,
  volume: number | undefined
): Promise<MediaAsset[]> => {
  const own =
    volume === undefined
      ? []
      : await mangaMediaRepository.getVolumeCover(mangaId, volume)
  if (own.length > 0) return own
  return await mangaMediaRepository.getMediaByEntityAndType({
    mangaId,
    mediaType: MediaType.COVER,
  })
}
