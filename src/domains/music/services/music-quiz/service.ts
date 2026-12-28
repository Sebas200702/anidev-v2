/**
 * Openings for new rounds of the `/music` quiz.
 *
 * @module domains/music/services/music-quiz/service
 * @remarks
 * Draws like the home shelves: a random era (or none), then a random sample of
 * the openings of its most popular anime.
 */
import { musicListService } from '@music/services/music-list'
import type { MusicCard, MusicListFiltersParams } from '@music/types'
import {
  HOME_SHELF_ERA_CHANCE,
  HOME_SHELF_ERAS,
  HOME_SHELF_MIN_ITEMS,
} from '@utils/home-shelf'
import { sampleInOrder, shuffle, type RandomSource } from '@utils/random'
import { runRandomQuery } from '@utils/random-query'

/** Openings the sample is taken from. */
const POOL = 48
const ROUNDS = 6

export const musicQuizService = {
  /**
   * @param excludeIds - Songs just asked, skipped while enough others remain
   * @param random - Uniform source (default `Math.random`)
   * @returns Openings in random order
   * @throws {InfraError} When the music list cannot be loaded
   */
  async getOpenings(
    excludeIds: readonly number[] = [],
    random: RandomSource = Math.random
  ): Promise<MusicCard[]> {
    const { items: pool } = await runRandomQuery<
      MusicListFiltersParams,
      MusicCard
    >(
      {
        base: { page: 1, limit: POOL, sort: 'popularity', type: 'OP' },
        draws: [{ options: HOME_SHELF_ERAS, chance: HOME_SHELF_ERA_CHANCE }],
        fetch: async (params) =>
          (await musicListService.getMusicListItems(params)).value,
        minItems: HOME_SHELF_MIN_ITEMS,
        take: POOL,
      },
      random
    )
    const fresh = pool.filter(({ id }) => !excludeIds.includes(id))
    const from = fresh.length >= ROUNDS ? fresh : pool
    return shuffle(sampleInOrder(from, ROUNDS, random), random)
  },
}
