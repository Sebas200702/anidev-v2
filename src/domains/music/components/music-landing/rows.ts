/**
 * Music cards as the rows the song cards draw.
 *
 * @module domains/music/components/music-landing/rows
 */
import type { MusicCard } from '@music/types'
import {
  mapSearchResultRows,
  type SearchResultRow,
} from '@search/mappers/search-result-row'

export const toSongRows = (songs: MusicCard[]): SearchResultRow[] =>
  mapSearchResultRows({ type: 'music', list: songs, total: songs.length })
