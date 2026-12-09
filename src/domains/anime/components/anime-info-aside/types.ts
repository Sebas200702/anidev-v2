/**
 * Types for the detail-page information aside.
 *
 * @module domains/anime/components/anime-info-aside/types
 */

/** A taxonomy or company name linked to its search results. */
export interface InfoLink {
  name: string
  href: string
}

/** A genre chip: linked when it maps to a search filter, plain otherwise. */
export interface GenreChip {
  name: string
  href?: string
}

/** One `dt`/`dd` pair of the information list. */
export interface InfoRow {
  label: string
  /** Plain text value (for linked rows, the names joined). */
  value: string
  /** When present, the value renders as these links instead of text. */
  links?: InfoLink[]
}
