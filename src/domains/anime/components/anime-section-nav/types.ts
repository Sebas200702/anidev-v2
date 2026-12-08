/**
 * Types for the detail-page section nav.
 *
 * @module domains/anime/components/anime-section-nav/types
 */

/** Anchor ids of the detail-page sections, in page order. */
export type DetailSectionId =
  | 'overview'
  | 'characters'
  | 'staff'
  | 'music'
  | 'media'
  | 'related'

/** One nav entry: the section's anchor id and its visible label. */
export interface DetailSection {
  id: DetailSectionId
  label: string
}
