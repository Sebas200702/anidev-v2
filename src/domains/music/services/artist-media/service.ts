/**
 * Images of an artist, as the gallery of its page shows them.
 *
 * @module domains/music/services/artist-media/service
 */
import type { AnimeMediaItem } from '@anime/types'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mapArtistGallery } from '@media/mappers/artist-gallery'
import { artistMediaRepository } from '@media/repositories/artist-media'
import { staffMediaRepository } from '@media/repositories/staff-media'
import { artistMediaCache } from '@music/cache/artist-detail'
import { artistDetailService } from '@music/services/artist-detail'

/** Rows of the linked person, `null` for an artist without one. */
const loadStaff = async (malId: number | undefined) =>
  malId === undefined
    ? null
    : { malId, assets: await staffMediaRepository.getMediaByStaffId(malId) }

/** Cached read of the images of one artist. */
export const artistMediaService = {
  /**
   * @param id - Internal artist id
   * @returns `{ value, isStale }` — its own images, then those of the linked
   * staff person, one item per picture
   * @throws {DomainError} `MUSIC_NOT_FOUND` for an unknown artist
   * @throws {InfraError} On database failure with no cached copy
   */
  async getGallery(id: number): Promise<StaleResult<AnimeMediaItem[]>> {
    const { value: artist } = await artistDetailService.getDetail(id)
    return artistMediaCache.wrapStale(id, async () => {
      const [own, staff] = await Promise.all([
        artistMediaRepository.getMediaByArtistId(id),
        loadStaff(artist.person?.malId),
      ])
      return mapArtistGallery(id, own, staff)
    })
  },
}
