/**
 * Constants of the quick-search modal.
 *
 * @module shared/components/quick-search/constants
 */
import type { QuickSearchType } from './types'

/** Tabs, in display order. */
export const QUICK_SEARCH_TABS: readonly {
  type: QuickSearchType
  label: string
}[] = [
  { type: 'anime', label: 'Anime' },
  { type: 'manga', label: 'Manga' },
  { type: 'music', label: 'Music' },
  { type: 'characters', label: 'Characters' },
]

/** Hits requested per search. */
export const QUICK_SEARCH_LIMIT = 5

/** Debounce between the last keystroke and the request (ms). */
export const QUICK_SEARCH_DEBOUNCE_MS = 250

/** Recent searches shown in the empty state. */
export const QUICK_SEARCH_HISTORY_LIMIT = 5

/** Genre shortcuts of the empty state: `[label, composed search path]`. */
export const QUICK_SEARCH_GENRES: readonly (readonly [string, string])[] = [
  ['Action', '/search/anime/genre-action'],
  ['Adventure', '/search/anime/genre-adventure'],
  ['Comedy', '/search/anime/genre-comedy'],
  ['Drama', '/search/anime/genre-drama'],
  ['Fantasy', '/search/anime/genre-fantasy'],
  ['Sci-Fi', '/search/anime/genre-sci-fi'],
  ['Slice of Life', '/search/anime/genre-slice-of-life'],
]
