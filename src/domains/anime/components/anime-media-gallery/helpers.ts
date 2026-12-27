/**
 * Pure helpers for the detail-page media gallery.
 *
 * @module domains/anime/components/anime-media-gallery/helpers
 */
import type { AnimeMediaItem } from '@anime/types'
import { parseYouTubeRef } from '@player/utils/youtube-ref'
import { MEDIA_CATEGORY_LABELS, MEDIA_TYPE_CATEGORIES } from './constants'
import type { GalleryFilter, GalleryItem, MediaCategory } from './types'

/**
 * Gallery category of a media item.
 *
 * @param item - Media item
 * @returns Its category; clear art, logos, icons and unknown image types
 * fall back to `art`
 *
 * @example
 * ```typescript
 * getMediaCategory({ ...item, mediaType: 'clearlogo' }) // → 'art'
 * ```
 */
export const getMediaCategory = ({
  mediaType,
}: AnimeMediaItem): MediaCategory =>
  MEDIA_TYPE_CATEGORIES[mediaType.toLowerCase()] ?? 'art'

/**
 * Whether a media item is a video (trailer) rather than an image.
 *
 * @param item - Media item
 */
export const isVideoMedia = (item: AnimeMediaItem): boolean =>
  getMediaCategory(item) === 'videos'

/**
 * Whether a media item is transparent artwork that must not be cropped.
 *
 * @param item - Media item
 */
export const isTransparentArt = (item: AnimeMediaItem): boolean =>
  getMediaCategory(item) === 'art'

/**
 * Lists the filter chips worth showing.
 *
 * @param items - Media items
 * @returns `all` plus one chip per category present, in
 * {@link MEDIA_CATEGORY_LABELS} order; empty for an empty gallery
 */
export const getGalleryFilters = (items: AnimeMediaItem[]): GalleryFilter[] => {
  if (items.length === 0) return []
  const counts = new Map<MediaCategory, number>()
  for (const item of items) {
    const category = getMediaCategory(item)
    counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  const categories = Object.entries(MEDIA_CATEGORY_LABELS) as [
    MediaCategory,
    string,
  ][]
  return [
    { id: 'all', label: 'All', count: items.length },
    ...categories
      .filter(([category]) => counts.has(category))
      .map(([id, label]) => ({ id, label, count: counts.get(id) ?? 0 })),
  ]
}

/**
 * YouTube id a video tile can launch in the player.
 *
 * @remarks
 * The media list carries `/media/...` proxy URLs, so the page passes the
 * catalog's own `trailerYoutubeId`; a direct YouTube URL still works.
 *
 * @param item - Media item
 * @param trailerYoutubeId - The anime's catalog trailer id
 * @returns The id, or `undefined` for images and non-YouTube videos
 */
export const getTileTrailerId = (
  item: AnimeMediaItem,
  trailerYoutubeId?: string | null
): string | undefined => {
  if (!isVideoMedia(item)) return undefined
  const direct = parseYouTubeRef(item.url)
  if (direct) return direct.id
  return item.source === 'youtube' ? (trailerYoutubeId ?? undefined) : undefined
}

/**
 * Credit lines of a gallery, each naming its image when there are several.
 */
export const getGalleryCredits = (items: GalleryItem[]) =>
  items.flatMap(({ credit, mediaType }, index) => {
    if (!credit) return []
    const kind = `${mediaType.charAt(0).toUpperCase()}${mediaType.slice(1)}`
    return [{ ...credit, name: items.length > 1 ? `${kind} ${index + 1}` : '' }]
  })
