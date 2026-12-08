/**
 * Types for the detail-page related section.
 *
 * @module domains/anime/components/anime-related/types
 */

/** One related-anime card. */
export interface RelatedCard {
  relation: string
  title: string
  /** `/anime/{relatedId}`, which redirects to the canonical slug URL. */
  href: string
}
