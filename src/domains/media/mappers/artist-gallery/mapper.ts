/**
 * Builds the images of a music artist: its own, then its staff person's.
 *
 * @module domains/media/mappers/artist-gallery/mapper
 */
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import type { MediaItem } from '@media/mappers/media-items'
import { MediaType, type MediaAsset } from '@media/types/media-types'
import { toPictureKey } from '@media/utils/picture-key'
import type { LinkedStaffMedia } from './types'

/** Staff items the artist does not already show. */
const toStaffItems = (
  { malId, assets }: LinkedStaffMedia,
  shown: Set<string>
): MediaItem[] => {
  const keys = new Map(assets.map(({ id, src }) => [id, toPictureKey(src)]))
  return mapEntityGallery('staff', malId, assets)
    .filter(({ id }) => !shown.has(keys.get(id) ?? ''))
    .map((item) => ({ ...item, id: -item.id }))
}

/**
 * @param artistId - `artist.id`
 * @param assets - Rows of `artist_media`, ordered by priority then id
 * @param staff - The linked staff person, `null` without one
 * @returns One item per picture. Staff items carry their row id negated, so
 * it cannot repeat the id of an artist row.
 */
export const mapArtistGallery = (
  artistId: number,
  assets: MediaAsset[],
  staff: LinkedStaffMedia | null
): MediaItem[] => {
  const own = mapEntityGallery('artist', artistId, assets)
  if (!staff) return own
  const shown = new Set(
    assets
      .filter(({ duplicateOf }) => duplicateOf == null)
      .map(({ src }) => toPictureKey(src))
  )
  return [...own, ...toStaffItems(staff, shown)]
}

/**
 * The picture that stands for an artist in cards and heros.
 *
 * @param artistId - `artist.id`
 * @param assets - Rows of `artist_media`, ordered by priority then id
 * @returns The `/media` URL of its preferred poster, `null` without one
 */
export const toArtistImageUrl = (
  artistId: number,
  assets: MediaAsset[] | null | undefined
): string | null => {
  const posters = (assets ?? []).filter(
    ({ mediaType }) => mediaType === MediaType.POSTER
  )
  return mapEntityGallery('artist', artistId, posters)[0]?.url ?? null
}
