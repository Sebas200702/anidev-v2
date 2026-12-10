/**
 * Maps artist search rows into artist cards.
 *
 * @module domains/music/mappers/artist-card/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { ArtistCard, ArtistCardRow } from '@music/types'

/**
 * Maps one artist row to its card, adding the staff portrait.
 *
 * @param row - Artist with its song and anime counts
 * @returns {@link ArtistCard}
 *
 * @remarks
 * The portrait is the linked MAL staff poster, built exactly like the theme
 * artists of the anime page; artists without `malId` have none (`null`).
 */
export const mapArtistCard = (row: ArtistCardRow): ArtistCard => ({
  ...row,
  imageUrl:
    row.malId == null
      ? null
      : buildMediaUrl({
          entity: 'staff',
          type: 'poster',
          size: 'small',
          entity_id: row.malId,
        }),
})
