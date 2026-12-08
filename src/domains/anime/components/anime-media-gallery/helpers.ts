/**
 * Pure helpers for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/helpers
 */
import type { AnimeMediaItem } from '@anime/types'
import type { GalleryFilter } from './types'

const VIDEO_MEDIA_TYPES = new Set(['trailer', 'video'])

/**
 * Whether a media item is a video (trailer) rather than an image.
 *
 * @param item - Media item
 */
export const isVideoMedia = ({ mediaType }: AnimeMediaItem): boolean =>
  VIDEO_MEDIA_TYPES.has(mediaType.toLowerCase())

/**
 * Splits the gallery into the featured trailer and the remaining tiles.
 *
 * @param items - Media items in source order
 * @returns The first video as `featured` (if any) and every other item
 */
export const splitGalleryMedia = (
  items: AnimeMediaItem[]
): { featured: AnimeMediaItem | undefined; rest: AnimeMediaItem[] } => {
  const featured = items.find(isVideoMedia)
  return { featured, rest: items.filter((item) => item !== featured) }
}

/**
 * Lists the filter chips worth showing.
 *
 * @param items - Media items
 * @returns `all` always (when non-empty), `videos`/`images` only when they
 * would match something
 */
export const getGalleryFilters = (items: AnimeMediaItem[]): GalleryFilter[] => {
  const videoCount = items.filter(isVideoMedia).length
  const candidates: [GalleryFilter, number][] = [
    [{ id: 'all', label: 'All' }, items.length],
    [{ id: 'videos', label: 'Videos' }, videoCount],
    [{ id: 'images', label: 'Images' }, items.length - videoCount],
  ]
  return candidates.filter(([, count]) => count > 0).map(([filter]) => filter)
}
