/**
 * The key that opens the quick search.
 *
 * @module domains/search/components/quick-search/search-key
 */
import { readPrefs } from '@player/services/persistence'

/** What opens it until the viewer picks another key in the shortcuts. */
export const DEFAULT_SEARCH_KEY = '/'

/** @returns The key chosen for "Search AniDev", or `/` */
export const getSearchKey = (): string => {
  try {
    const keys: Record<string, string | undefined> = readPrefs().controls.keys
    return keys.search || DEFAULT_SEARCH_KEY
  } catch {
    return DEFAULT_SEARCH_KEY
  }
}
