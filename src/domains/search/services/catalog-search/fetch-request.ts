/**
 * One page of plain cards for a catalog request, from that catalog's own
 * list or search service.
 *
 * @module domains/search/services/catalog-search/fetch-request
 */
import { animeListService } from '@anime/services/anime-list'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { mangaListService } from '@manga/services/manga-list'
import { artistSearchService } from '@music/services/artist-search'
import { musicListService } from '@music/services/music-list'
import { characterService } from '@people/services/character'
import { personService } from '@people/services/person'
import type { CatalogPageRequest } from '@search/mappers/catalog-request'
import { searchProducersService } from '@search/services/search-producers'
import type { CatalogSearchCardsPage } from '@search/types/catalog-search-service-types'

/**
 * Delegates a catalog request to its service and tags the page with its type.
 *
 * @remarks
 * Every service keeps its own matching, ranking, parental floor and cache;
 * see {@link fetchCatalogPage} for the free-text semantics of each catalog.
 *
 * @throws {InfraError} On repository or cache failures
 */
export const fetchCatalogRequest = async (
  request: CatalogPageRequest
): Promise<StaleResult<CatalogSearchCardsPage>> => {
  switch (request.type) {
    case 'anime': {
      const { value, isStale } = await animeListService.getAnimeList(
        request.params
      )
      return { value: { type: 'anime', ...value }, isStale }
    }
    case 'manga': {
      const { value, isStale } = await mangaListService.getMangaList(
        request.params
      )
      return { value: { type: 'manga', ...value }, isStale }
    }
    case 'music': {
      const { value, isStale } = await musicListService.getMusicList(
        request.params
      )
      return { value: { type: 'music', ...value }, isStale }
    }
    case 'characters': {
      const { value, isStale } = await characterService.search(request.params)
      return { value: { type: 'characters', ...value }, isStale }
    }
    case 'artists': {
      const { value, isStale } = await artistSearchService.search(
        request.params
      )
      return { value: { type: 'artists', ...value }, isStale }
    }
    case 'staff': {
      const { value, isStale } = await personService.search(request.params)
      return { value: { type: 'staff', ...value }, isStale }
    }
    case 'studios': {
      const { value, isStale } = await searchProducersService.searchStudios(
        request.params
      )
      return { value: { type: 'studios', ...value }, isStale }
    }
    case 'magazines': {
      const { value, isStale } = await searchProducersService.searchMagazines(
        request.params
      )
      return { value: { type: 'magazines', ...value }, isStale }
    }
  }
}
