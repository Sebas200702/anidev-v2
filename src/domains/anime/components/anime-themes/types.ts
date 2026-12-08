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
  /** Linked artist names joined with `, `, or the artist from the title */
  artist?: string
  /** Portrait of the first linked artist that has one */
  artistImageUrl?: string
  /** `Eps 1-25`, omitted when the range is unknown */
  episodes?: string
  url: string
  /** One store link per provider, Spotify first */
  streams: Array<{ provider: string; url: string }>
  /** Audio preview played by the row's play button */
  audioUrl?: string
  /** Song cover art; the artist portrait stands in without it */
  coverUrl?: string
}
