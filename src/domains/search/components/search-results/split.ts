/**
 * Splits one catalog's results into the shape each grid draws.
 *
 * @module domains/search/components/search-results/split
 */
import type { AnimeCard } from '@anime/types'
import {
  mapSearchResultRows,
  type SearchResultRow,
} from '@search/mappers/search-result-row'
import type {
  CatalogSearchResult,
  CharacterSearchCard,
} from '@search/services/catalog-search'

/** How the non-anime rows are drawn. */
export type SearchRowLayout = 'books' | 'songs' | 'people' | 'list'

/** The props of {@link SearchResults} for one result page. */
export interface SplitResults {
  anime: AnimeCard[]
  characters: CharacterSearchCard[]
  rows: SearchResultRow[]
  layout: SearchRowLayout
}

const ROW_LAYOUTS: Record<
  Exclude<CatalogSearchResult['type'], 'anime' | 'characters'>,
  SearchRowLayout
> = {
  manga: 'books',
  music: 'songs',
  artists: 'people',
  staff: 'people',
  studios: 'list',
  magazines: 'list',
}

/**
 * Anime and characters keep their own cards; the rest become rows drawn as
 * book covers (manga), songs (music), portraits (artists, staff) or a list
 * (studios, magazines).
 */
export const splitResults = (result: CatalogSearchResult): SplitResults => {
  const empty = { anime: [], characters: [], rows: [], layout: 'list' as const }
  if (result.type === 'anime') return { ...empty, anime: result.list }
  if (result.type === 'characters') {
    return { ...empty, characters: result.list }
  }
  return {
    ...empty,
    rows: mapSearchResultRows(result),
    layout: ROW_LAYOUTS[result.type],
  }
}
