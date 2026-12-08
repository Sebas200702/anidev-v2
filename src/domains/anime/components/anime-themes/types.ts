/**
 * Types for the detail-page openings & endings list.
 *
 * @module domains/anime/components/anime-themes/types
 */

/** One display row of the themes list. */
export interface ThemeRow {
  /** `OP n` / `ED n` */
  label: string
  song: string
  artist?: string
  /** `Eps 1-25`, omitted when the range is unknown */
  episodes?: string
  url: string
}
