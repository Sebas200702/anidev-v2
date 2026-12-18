/**
 * Shared loading and caching of the rows behind the printed-media detail
 * payloads (`/api/manga/:malId` and `/full`).
 *
 * @module domains/manga/services/manga-detail-rows/service
 */
import { mangaNotFound } from '@manga/errors/manga-not-found-error'
import type { MapMangaFullInput } from '@manga/mappers/manga-full'
import { mangaCastRepository } from '@manga/repositories/manga-cast'
import { mangaDetailsRepository } from '@manga/repositories/manga-details'
import { mangaTaxonomyRepository } from '@manga/repositories/manga-taxonomy'
import { mangaTitlesRepository } from '@manga/repositories/manga-titles'

/**
 * Loads every row a detail payload needs, in parallel.
 *
 * @param mangaId - MyAnimeList id of the work
 * @returns The rows for {@link mapMangaToFullDetails} (a superset of the
 *   detail mapper input)
 * @throws {DomainError} `MANGA_NOT_FOUND` when the work does not exist or is
 *   adult (parental `safe` floor, enforced by the repository)
 * @throws {InfraError} On database failure
 */
export const loadMangaDetailRows = async (
  mangaId: number
): Promise<MapMangaFullInput> => {
  const work = await mangaDetailsRepository.getManga(mangaId)
  if (!work) throw mangaNotFound(mangaId)

  const [
    genres,
    themes,
    demographics,
    characters,
    staff,
    publishers,
    related,
    externalLinks,
    synonyms,
  ] = await Promise.all([
    mangaTaxonomyRepository.getGenres(mangaId),
    mangaTaxonomyRepository.getThemes(mangaId),
    mangaTaxonomyRepository.getDemographics(mangaId),
    mangaCastRepository.getCharacters(mangaId),
    mangaDetailsRepository.getStaff(mangaId),
    mangaDetailsRepository.getPublishers(mangaId),
    mangaDetailsRepository.getRelated(mangaId),
    mangaDetailsRepository.getExternalLinks(mangaId),
    mangaTitlesRepository.getSynonyms(mangaId),
  ])
  const voiceActors = await mangaCastRepository.getVoiceActors(
    characters.map(({ characterId }) => characterId)
  )

  return {
    work,
    genres,
    themes,
    demographics,
    characters,
    voiceActors,
    staff,
    publishers,
    related,
    externalLinks,
    synonyms,
  }
}
