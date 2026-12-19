/**
 * Types of the search result rows shared by the quick-search modal and
 * the search page.
 *
 * @module domains/search/utils/search-rows/types
 */

/** Catalogs the modal can search (mirrors `GET /api/search?type=`). */
export type QuickSearchType =
  | 'anime'
  | 'manga'
  | 'music'
  | 'characters'
  | 'artists'
  | 'staff'
  | 'studios'
  | 'magazines'

/** A tab: one catalog, or `all` (every catalog, grouped). */
export type QuickSearchScope = QuickSearchType | 'all'

/** Shape of the row thumbnail; it tells the catalog before the text does. */
export type QuickSearchThumb = 'poster' | 'book' | 'square' | 'round' | 'logo'

/** One playback store link of a music row. */
export interface QuickSearchStream {
  provider: string
  url: string
}

/** One hit, flattened for the list. */
export interface QuickSearchRow {
  /** Unique DOM id, also the `aria-activedescendant` target. */
  id: string
  type: QuickSearchType
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  /** Second line: artist, kanji name, works… */
  subtitle?: string
  /** Mono caps facts joined with " · ". */
  meta: string
  /** Raw catalog status (anime/manga); the renderer turns it into a chip. */
  status?: string
  /** Badge before the title (`OP`, `ED`). */
  badge?: string
  /** Outlined label before the facts (`MAIN`, `VOICE ACTOR`, `STUDIO`). */
  tag?: string
  /** Pre-formatted score, when the catalog has one. */
  score?: string
  /** Small caption under the score (`#1 RANKED`). */
  note?: string
  imageUrl?: string
  thumb: QuickSearchThumb
  /** Music only: audio preview and store links. */
  audioUrl?: string
  /** Music only: `false` for a song with no audio (no play, no queue). */
  isPlayable?: false
  streams?: QuickSearchStream[]
  /** Where activating the row goes. */
  href: string
}

/** Rows of one catalog, shown under a section label. */
export interface QuickSearchGroup {
  type: QuickSearchType
  label: string
  rows: QuickSearchRow[]
  total?: number
}
