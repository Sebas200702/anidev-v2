/**
 * A fresh hand for the "Pick tonight's anime" cards of `/anime`.
 *
 * @module domains/anime/services/anime-pick/service
 * @remarks
 * Draws like the home anime shelves ({@link animeShelfService}): a random genre
 * (± era), then a random sample of that theme's most popular titles.
 */
import { animeService } from '@anime/services/anime'
import { animeShelfService } from '@anime/services/anime-shelf'
import { sampleInOrder, shuffle, type RandomSource } from '@utils/random'
import type { AnimeHand } from './types'

const HAND = 3

export const animePickService = {
  /**
   * @param excludeIds - Anime just dealt, skipped while enough others remain
   * @param random - Uniform source (default `Math.random`)
   * @returns Up to three anime; one whose details fail comes without facts
   * @throws {InfraError} When the anime list cannot be loaded
   */
  async getHand(
    excludeIds: readonly number[] = [],
    random: RandomSource = Math.random
  ): Promise<AnimeHand> {
    const { items: pool } = await animeShelfService.getShelf(random)
    const fresh = pool.filter(({ malId }) => !excludeIds.includes(malId))
    const items = shuffle(
      sampleInOrder(fresh.length >= HAND ? fresh : pool, HAND, random),
      random
    )
    const details = await Promise.allSettled(
      items.map(({ malId }) => animeService.getAnimeDetails(malId))
    )
    const facts = details.flatMap((result) => {
      if (result.status !== 'fulfilled') return []
      const { malId, genres, synopsis } = result.value.value
      return [{ malId, genres: genres.slice(0, 4), synopsis }]
    })
    return { items, facts }
  },
}
