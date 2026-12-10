/**
 * Maps producer search rows to cards, attaching the logo URL.
 *
 * @module domains/search/mappers/studio-card
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { StudioSearchRow } from '@search/repositories/search-producers'
import type { StudioSearchCard } from '@search/services/catalog-search/types'

/**
 * `/media/studio/:id/logo` when the producer has a logo, else `null`.
 * Magazines are producers too, so they share it.
 */
export const toProducerLogoUrl = (
  malId: number,
  hasLogo: boolean
): string | null =>
  hasLogo
    ? buildMediaUrl({ entity: 'studio', type: 'logo', entity_id: malId })
    : null

/** A studio row as its card. */
export const mapStudioCard = ({
  hasLogo,
  ...row
}: StudioSearchRow): StudioSearchCard => ({
  ...row,
  imageUrl: toProducerLogoUrl(row.malId, hasLogo),
})
