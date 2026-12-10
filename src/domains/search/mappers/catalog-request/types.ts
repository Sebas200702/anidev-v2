/**
 * Types of the search-state → catalog request mapper.
 *
 * @module domains/search/mappers/catalog-request/types
 */
import type { AnimeFiltersParams } from '@anime/types'
import type { MangaFiltersParams } from '@manga/types'
import type { ArtistSearchQuery, MusicListFiltersParams } from '@music/types'
import type { CharacterSearchQuery, PersonSearchQuery } from '@people/types'
import type { SearchUrlState } from '@search/utils/search-url'
import type {
  MagazineSearchQuery,
  StudioSearchQuery,
} from '@search/repositories/search-producers'

/**
 * One page request of one catalog, in the parameters its own list or
 * search service takes.
 */
export type CatalogPageRequest =
  | { type: 'anime'; params: AnimeFiltersParams }
  | { type: 'manga'; params: MangaFiltersParams }
  | { type: 'music'; params: MusicListFiltersParams }
  | { type: 'characters'; params: CharacterSearchQuery }
  | { type: 'artists'; params: ArtistSearchQuery }
  | { type: 'staff'; params: PersonSearchQuery }
  | { type: 'studios'; params: StudioSearchQuery }
  | { type: 'magazines'; params: MagazineSearchQuery }

/** Catalog of a {@link CatalogPageRequest}. */
export type CatalogRequestType = CatalogPageRequest['type']

/** A parsed search state for one catalog (any type but `all`). */
export type CatalogState = SearchUrlState & { type: CatalogRequestType }
