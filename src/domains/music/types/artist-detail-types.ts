/**
 * Domain types of the artist detail page.
 *
 * @module domains/music/types/artist-detail
 */

/** `artist` row joined to the staff profile it links to by `malId`. */
export interface ArtistDetailRow {
  id: number
  name: string
  malId: number | null
  /** Birth date as stored on the staff row (`1980-01-21`). */
  birthday: string | null
  /** Staff biography: `Key: value` lines followed by free text. */
  about: string | null
}

/** Themes of an artist (parental floor applied), split by type. */
export interface ArtistThemeStatsRow {
  themes: number
  openings: number
  endings: number
}

/** Themes released in one year; `year` is `null` for undated themes. */
export interface ArtistYearRow {
  year: number | null
  themes: number
}

/** One label/value fact of the information panel. */
export interface ArtistInfoRow {
  label: string
  value: string
}

/** One social profile read from the staff biography. */
export interface ArtistLink {
  label: string
  /** Account name as written (`@NM_NANAPARTY`). */
  handle: string
  href: string
}

/** One bar of the themes-by-year chart. */
export interface ArtistYearBar {
  year: number
  themes: number
}

/** Everything the artist page shows besides its paged lists. */
export interface ArtistDetail {
  id: number
  name: string
  malId: number | null
  /** Staff portrait; `null` without a linked staff row. */
  imageUrl: string | null
  /** Artwork of the most popular anime that uses a song of the artist. */
  backdropUrl: string | null
  /** `Jan 21, 1980`, when the staff row carries a valid date. */
  birthday: string | null
  /** Free-text part of the staff biography; `null` when it only has facts. */
  bio: string | null
  info: ArtistInfoRow[]
  links: ArtistLink[]
  themes: number
  openings: number
  endings: number
  anime: number
  /** Columns from the first to the last dated year, gaps as `0`. */
  years: ArtistYearBar[]
  undatedThemes: number
}
