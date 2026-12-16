/**
 * Turns the stored gallery rows into `/media` URLs.
 *
 * @module domains/manga/mappers/manga-gallery/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MangaGalleryRows } from '@manga/repositories/manga-gallery'
import type { MangaGallery } from './types'

/**
 * @param malId - MyAnimeList id of the work
 * @param rows - Volumes with a cover and whether a banner exists
 * @returns The gallery; `/media` only serves whole volumes from 1 up, so the
 * rest are left out
 */
export const mapMangaGallery = (
  malId: number,
  { volumes, hasBanner }: MangaGalleryRows
): MangaGallery => {
  const base = { entity: 'manga', entity_id: malId }
  return {
    covers: volumes
      .map(Number)
      .filter((volume) => Number.isInteger(volume) && volume > 0)
      .map((volume) => ({
        volume,
        url: buildMediaUrl({ ...base, type: 'volume', index: volume }),
      })),
    ...(hasBanner
      ? { bannerUrl: buildMediaUrl({ ...base, type: 'banner' }) }
      : {}),
  }
}
