/**
 * Pure helpers for the detail-page related section.
 *
 * @module domains/anime/components/anime-related/helpers
 */
import type { AnimeFullDetails } from '@anime/types'
import type { RelatedCard } from './types'

/**
 * Flattens relation groups into cards, skipping entries without a title.
 *
 * @param relations - Relation groups from the full DTO
 * @returns One card per titled related anime, in group order
 */
export const flattenRelations = (
  relations: AnimeFullDetails['relations']
): RelatedCard[] =>
  relations.flatMap(({ relation, entry }) =>
    entry
      .filter(({ title }) => title.trim() !== '')
      .map(({ relatedId, title }) => ({
        relation,
        title,
        href: `/anime/${relatedId}`,
      }))
  )
