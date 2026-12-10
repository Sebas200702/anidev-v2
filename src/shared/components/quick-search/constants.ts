/**
 * Constants of the quick-search modal.
 *
 * @module shared/components/quick-search/constants
 */
import type { QuickSearchScope, QuickSearchType } from './types'

/** Tabs, in display order; `all` is the default. */
export const QUICK_SEARCH_TABS: readonly {
  type: QuickSearchScope
  label: string
}[] = [
  { type: 'all', label: 'All' },
  { type: 'anime', label: 'Anime' },
  { type: 'manga', label: 'Manga' },
  { type: 'music', label: 'Music' },
  { type: 'characters', label: 'Characters' },
  { type: 'artists', label: 'Artists' },
  { type: 'staff', label: 'Staff' },
  { type: 'studios', label: 'Studios' },
  { type: 'magazines', label: 'Magazines' },
]

/** Section label per catalog (All tab, history scope). */
export const QUICK_SEARCH_LABELS: Record<QuickSearchType, string> = {
  anime: 'Anime',
  manga: 'Manga',
  music: 'Music',
  characters: 'Characters',
  artists: 'Artists',
  staff: 'Staff',
  studios: 'Studios',
  magazines: 'Magazines',
}

/** Catalogs searched by the All tab, in section order. */
export const QUICK_SEARCH_ALL_TYPES: readonly QuickSearchType[] = [
  'anime',
  'manga',
  'music',
  'characters',
  'artists',
  'staff',
  'studios',
  'magazines',
]

/** Catalogs the full search page serves (every one since the advanced page). */
export const QUICK_SEARCH_PAGE_TYPES: readonly QuickSearchType[] = [
  'anime',
  'manga',
  'music',
  'characters',
  'artists',
  'staff',
  'studios',
  'magazines',
]

/** Hits requested per search on a single-catalog tab. */
export const QUICK_SEARCH_LIMIT = 5

/** Hits requested per catalog on the All tab. */
export const QUICK_SEARCH_ALL_LIMIT = 2

/** Debounce between the last keystroke and the request (ms). */
export const QUICK_SEARCH_DEBOUNCE_MS = 400

/** Recent searches shown in the empty state. */
export const QUICK_SEARCH_HISTORY_LIMIT = 5

/** Trending searches shown in the empty state. */
export const QUICK_SEARCH_TRENDING_LIMIT = 8

/** `sessionStorage` key of the query kept across page navigations. */
export const QUICK_SEARCH_SESSION_KEY = 'anidev:quick-search'

/** Cast role shown when the catalog has none for a character. */
export const UNKNOWN_CHARACTER_ROLE = 'Unknown'

/** Session restored when nothing (valid) was stored. */
export const QUICK_SEARCH_EMPTY_SESSION: Readonly<{
  q: string
  scope: QuickSearchScope
}> = { q: '', scope: 'all' }
