/**
 * Types of the search results component.
 *
 * @module domains/search/components/search-results/types
 */
import type { AnimeCard } from '@anime/types'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import type { CharacterSearchCard } from '@search/services/catalog-search'

/** How the non-anime rows are drawn. */
export type SearchRowLayout = 'books' | 'songs' | 'people' | 'list'

/** The props of {@link SearchResults} for one result page. */
export interface SplitResults {
  anime: AnimeCard[]
  characters: CharacterSearchCard[]
  rows: SearchResultRow[]
  layout: SearchRowLayout
}
