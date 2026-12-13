/**
 * Banner of the character and person pages.
 *
 * @module domains/people/services/people-backdrop/service
 */
import { animeBackdropService } from '@anime/services/anime-backdrop'
import { backdropAnimeRepository } from '@people/repositories/backdrop-anime'

/**
 * Banner of the people pages: the artwork of the most popular anime they
 * appear in or worked on. Never throws; without artwork it answers
 * `undefined` and the hero draws its plain plate.
 */
export const peopleBackdropService = {
  /**
   * @param malId - MyAnimeList character id
   * @returns A `/media` URL of an existing image, or `undefined`
   */
  getCharacterBackdropUrl(malId: number): Promise<string | undefined> {
    return animeBackdropService.getScopedBackdropUrl(`character:${malId}`, () =>
      backdropAnimeRepository.getCharacterAnimeIds(malId)
    )
  },

  /**
   * @param malId - MyAnimeList person id (staff credits and voiced characters)
   * @returns A `/media` URL of an existing image, or `undefined`
   */
  getPersonBackdropUrl(malId: number): Promise<string | undefined> {
    return animeBackdropService.getScopedBackdropUrl(`person:${malId}`, () =>
      backdropAnimeRepository.getPersonAnimeIds(malId)
    )
  },
}
