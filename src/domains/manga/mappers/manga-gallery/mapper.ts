/**
 * Builds the media gallery of a printed work.
 *
 * @module domains/manga/mappers/manga-gallery/mapper
 * @remarks
 * Same item shape as the anime gallery, which renders it. An image stored
 * twice (a volume cover also listed as a work cover, or the sizes and formats
 * of one MyAnimeList file) is shown once.
 */
import { mapMediaItems } from '@media/mappers/media-items'
import { buildMediaUrl } from '@media/mappers/media-url'
import { type MediaAsset, MediaSize, MediaType } from '@media/types/media-types'
import { isProviderPlaceholderUrl } from '@media/utils/provider-placeholder'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'
import { toPictureTag } from '@media/utils/picture-tag'
import type { MangaVolumeCoverRow } from '@manga/types'
import type { MangaGalleryItem } from './types'

/** `…/manga/3/249658l.webp` and `…/manga/3/249658.jpg` are one picture. */
const toPictureKey = (src: string): string =>
  src.includes('myanimelist.net')
    ? src.replace(/[lt]?\.(?:jpe?g|webp|png)$/i, '')
    : src

const toVolumeItems = (
  malId: number,
  volumes: readonly MangaVolumeCoverRow[]
): MangaGalleryItem[] =>
  volumes
    .map(({ volume, coverUrl }) => ({ volume: Number(volume), coverUrl }))
    // `/media` serves whole volumes from 1 up.
    .filter(({ volume }) => Number.isInteger(volume) && volume > 0)
    .map(({ volume, coverUrl }) => ({
      id: volume,
      mediaType: MediaType.VOLUME,
      size: MediaSize.DEFAULT,
      source: 'custom',
      label: `Vol. ${volume}`,
      url: buildMediaUrl({
        entity: 'manga',
        entity_id: malId,
        type: MediaType.VOLUME,
        index: volume,
        version: toPictureTag(coverUrl),
      }),
    }))

/**
 * @param malId - MyAnimeList id of the work
 * @param volumes - Volumes with a cover, ascending
 * @param assets - Every image of the work, ordered by priority then id
 * @returns Banners, then volume covers, then the other images
 */
export const mapMangaGallery = (
  malId: number,
  volumes: readonly MangaVolumeCoverRow[],
  assets: MediaAsset[]
): MangaGalleryItem[] => {
  const usable = assets.filter(
    ({ src }) => !isProviderPlaceholderUrl(src) && !isUnsafeArtworkUrl(src)
  )
  const items = mapMediaItems('manga', malId, usable)
  const seen = new Set(volumes.map(({ coverUrl }) => coverUrl))
  const unique = usable.flatMap(({ src }, index) => {
    const key = toPictureKey(src)
    const item = items[index]
    if (!item || seen.has(key)) return []
    seen.add(key)
    return [item]
  })
  const isBanner = ({ mediaType }: MangaGalleryItem) =>
    mediaType === MediaType.BANNER
  return [
    ...unique.filter(isBanner),
    ...toVolumeItems(malId, volumes),
    ...unique.filter((item) => !isBanner(item)),
  ]
}
