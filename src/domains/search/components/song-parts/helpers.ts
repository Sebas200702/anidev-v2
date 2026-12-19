/**
 * Pure helpers of the song card parts.
 *
 * @module domains/search/components/song-parts/helpers
 */
import { THEME_STORES } from '@anime/components/theme-player/constants'
import type { QuickSearchStream } from '@search/utils/search-rows'
import type { SongStore } from './types'

/**
 * The song's stream links that have a store glyph, in the order given.
 */
export const getSongStores = (
  streams: readonly QuickSearchStream[] | undefined
): SongStore[] =>
  (streams ?? []).flatMap(({ provider, url }) => {
    const store = THEME_STORES[provider]
    return store ? [{ icon: store.icon, name: store.name, url }] : []
  })
