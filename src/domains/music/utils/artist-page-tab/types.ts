/**
 * Types of the artist page tabs.
 *
 * @module domains/music/utils/artist-page-tab/types
 */
import type { ARTIST_TABS } from './constants'

/** One artist page tab id (`overview`, `songs`, …). */
export type ArtistTab = (typeof ARTIST_TABS)[number]

/** Identifies the artist whose tab URLs are built. */
export interface ArtistTabTarget {
  id: number
  slug: string
}

/** One tab of the nav: its id, label and item count. */
export interface ArtistTabLink {
  id: ArtistTab
  label: string
  count?: number
}

/** How many items each tab lists; `0` or `undefined` hides the tab. */
export interface ArtistTabCounts {
  songs: number
  anime: number
  voices: number
  media: number
}
