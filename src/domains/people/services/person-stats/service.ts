/**
 * Person aggregates: anime per decade, positions, languages, aliases.
 *
 * @module domains/people/services/person-stats/service
 */
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { peopleCacheKey, withPeopleCache } from '@people/cache/people-cache'
import { personStatsRepository } from '@people/repositories/person-stats'
import type { PersonStats } from '@people/types'
import { buildPersonStats } from './helpers'

/** Coordinates the cached person aggregates. */
export const personStatsService = {
  /**
   * Loads what the person page summarizes beyond the profile row: the anime
   * voiced per decade, the positions held (split from the source's joined
   * `role` text), the dub languages with their role counts and the
   * alternative names. An unknown person yields empty aggregates.
   *
   * @param malId - MyAnimeList person id
   * @returns `{ value, isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  getStats(malId: number): Promise<StaleResult<PersonStats>> {
    return withPeopleCache(
      peopleCacheKey('person', 'stats', malId),
      CacheTtl.Long,
      async () => {
        const [voicedAnime, decades, positions, languages, alternativeNames] =
          await Promise.all([
            personStatsRepository.countVoicedAnime(malId),
            personStatsRepository.getAnimeByDecade(malId),
            personStatsRepository.getPositions(malId),
            personStatsRepository.getLanguages(malId),
            personStatsRepository.getAlternativeNames(malId),
          ])
        return buildPersonStats({
          voicedAnime,
          decades,
          positions,
          languages,
          alternativeNames,
        })
      }
    )
  },
}
