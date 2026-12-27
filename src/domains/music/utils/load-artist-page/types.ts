/**
 * Types of the artist page loader.
 *
 * @module domains/music/utils/load-artist-page/types
 */
import type { AnimeCard, AnimeMediaItem } from '@anime/types'
import type { PersonVoice } from '@people/types'
import type { SearchResultRow } from '@search/mappers/search-result-row'

/** One list of the page: the items of the loaded page and the full total. */
export interface ArtistList<T> {
  items: T[]
  total: number
}

/**
 * The lists the active tab needs; a list the tab does not show is `null`,
 * and so is one whose source failed (its section and tab then disappear).
 */
export interface ArtistPageSections {
  songs: ArtistList<SearchResultRow> | null
  anime: ArtistList<AnimeCard> | null
  /** Always `null` for an artist without a linked staff row. */
  voices: ArtistList<PersonVoice> | null
  /** Loaded on every tab: the nav counts it. */
  media: AnimeMediaItem[] | null
}
