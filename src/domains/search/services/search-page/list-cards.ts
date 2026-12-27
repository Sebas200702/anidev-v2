/**
 * Cards of one catalog request **without** its total.
 *
 * @module domains/search/services/search-page/list-cards
 */
import { animeListService } from '@anime/services/anime-list'
import { mangaListService } from '@manga/services/manga-list'
import { mapArtistCard } from '@music/mappers/artist-card'
import { artistSearchRepository } from '@music/repositories/artist-search'
import { musicListService } from '@music/services/music-list'
import { mapCharacterCard } from '@people/mappers/character'
import { mapPersonCard } from '@people/mappers/person'
import { characterSearchRepository } from '@people/repositories/character-search'
import { personSearchRepository } from '@people/repositories/person-search'
import type { CatalogPageRequest } from '@search/mappers/catalog-request'
import { mapMagazineCard } from '@search/mappers/magazine-card'
import { mapStudioCard } from '@search/mappers/studio-card'
import { searchProducersRepository } from '@search/repositories/search-producers'
import {
  normalizeMagazineQuery,
  normalizeStudioQuery,
} from '@search/services/search-producers'

/**
 * For the landing, which shows cards but never how many match.
 *
 * @remarks
 * Anime, manga and music use their cached list-only services; the other
 * catalogs have none, so their repository page is read directly and the
 * caller caches what it keeps.
 *
 * @throws {InfraError} On repository failures
 */
export const listCards = async (
  request: CatalogPageRequest
): Promise<unknown[]> => {
  switch (request.type) {
    case 'anime':
      return (await animeListService.getAnimeListItems(request.params)).value
    case 'manga':
      return (await mangaListService.getMangaListItems(request.params)).value
    case 'music':
      return (await musicListService.getMusicListItems(request.params)).value
    case 'characters': {
      const rows = await characterSearchRepository.search(request.params)
      return rows.map(mapCharacterCard)
    }
    case 'artists': {
      const rows = await artistSearchRepository.search(request.params)
      return rows.map(mapArtistCard)
    }
    case 'staff': {
      const rows = await personSearchRepository.search(request.params)
      return rows.map(mapPersonCard)
    }
    case 'studios': {
      const query = normalizeStudioQuery(request.params)
      const rows = await searchProducersRepository.getStudios(query)
      return rows.map(mapStudioCard)
    }
    case 'magazines': {
      const query = normalizeMagazineQuery(request.params)
      const rows = await searchProducersRepository.getMagazines(query)
      return rows.map(mapMagazineCard)
    }
  }
}
