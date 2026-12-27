/**
 * Maps artist search rows into artist cards.
 *
 * @module domains/music/mappers/artist-card/mapper
 */
import { toArtistImageUrl } from '@media/mappers/artist-gallery'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { ArtistCard, ArtistCardRow } from '@music/types'
import { toStaffPortraitId } from '@music/utils/same-person'

/**
 * Maps one artist row to its card, adding its picture.
 *
 * @param row - Artist with its counts and the names of its linked staff row
 * @returns {@link ArtistCard}
 *
 * @remarks
 * The artist's own image comes first; else the linked MAL staff poster, built exactly like the theme
 * artists of the anime page. An artist without `malId`, or linked to a staff
 * row with another name, has none (`imageUrl` is `null`).
 */
export const mapArtistCard = ({
  staff,
  media,
  ...row
}: ArtistCardRow): ArtistCard => {
  const staffId = toStaffPortraitId(row.name, row.malId, staff)
  return {
    ...row,
    imageUrl:
      toArtistImageUrl(row.id, media) ??
      (staffId === null
        ? null
        : buildMediaUrl({
            entity: 'staff',
            type: 'poster',
            size: 'small',
            entity_id: staffId,
          })),
  }
}
