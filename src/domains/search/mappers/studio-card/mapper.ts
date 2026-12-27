/**
 * Maps producer search rows to cards, attaching the logo URL.
 *
 * @module domains/search/mappers/studio-card
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { StudioSearchCard, StudioSearchRow } from '@search/types'

/**
 * `/media/studio/:id/logo` when the producer has a logo, else `null`.
 */
export const toProducerLogoUrl = (
  malId: number,
  hasLogo: boolean
): string | null =>
  hasLogo
    ? buildMediaUrl({ entity: 'studio', type: 'logo', entity_id: malId })
    : null

/** `/media/magazine/:id/logo` when the magazine has a logo, else `null`. */
export const toMagazineLogoUrl = (
  malId: number,
  hasLogo: boolean
): string | null =>
  hasLogo
    ? buildMediaUrl({ entity: 'magazine', type: 'logo', entity_id: malId })
    : null

/** A studio row as its card. */
export const mapStudioCard = ({
  hasLogo,
  ...row
}: StudioSearchRow): StudioSearchCard => ({
  ...row,
  imageUrl: toProducerLogoUrl(row.malId, hasLogo),
})
