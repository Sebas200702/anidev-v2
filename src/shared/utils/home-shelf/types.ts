/**
 * Types of the home category shelves.
 *
 * @module shared/utils/home-shelf/types
 */

/** Catalog a shelf lists. */
export type HomeShelfKind = 'anime' | 'manga' | 'music'

/** Theme drawn for a shelf (every field optional: relaxation drops them). */
export interface HomeShelfTheme {
  /** Catalog genre name (`Romance`). */
  genre?: string
  /** Theme type of a music shelf. */
  format?: 'OP' | 'ED'
  yearFrom?: number
  yearTo?: number
}

/** Heading copy of a shelf, derived from its theme. */
export interface HomeShelfHeading {
  title: string
  /** Era label (`2013–2019`, `2020–Now`), when the theme has one. */
  detail?: string
  /** Japanese name drawn behind the heading. */
  kanji: string
}

/**
 * One shelf of the home page, ready to render.
 *
 * @typeParam T - Card type of the catalog (`AnimeCard`, `MangaCard`, `MusicCard`)
 */
export interface HomeShelf<T> extends HomeShelfHeading {
  group: 'shelf'
  kind: HomeShelfKind
  /** Filtered search with the shelf's genre or format, most popular first. */
  viewAllHref: string
  items: T[]
}
