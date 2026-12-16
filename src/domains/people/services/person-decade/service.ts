/**
 * The anime behind one bar of the decade chart.
 *
 * @module domains/people/services/person-decade/service
 */
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { peopleCacheKey, withPeopleCache } from '@people/cache/people-cache'
import { mapPersonCredit } from '@people/mappers/person'
import { personDecadeAnimeRepository } from '@people/repositories/person-decade-anime'
import type { PersonCredit } from '@people/types'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Coordinates the cached decade drill-down. */
export const personDecadeService = {
  /**
   * Lists the anime a person voices in one decade, newest first.
   *
   * @param malId - MyAnimeList person id
   * @param decade - First year of the decade (`2010`)
   * @param limit - Maximum anime returned
   * @param offset - Anime skipped (the page start)
   * @returns `{ value, isStale }`; `positions` holds the voiced characters
   * @throws {InfraError} On database failure with no cached copy
   */
  getAnime(
    malId: number,
    decade: number,
    limit: number,
    offset = 0
  ): Promise<StaleResult<PersonCredit[]>> {
    return withPeopleCache(
      peopleCacheKey(
        'person',
        `decade-anime:v${CACHE_VERSIONS.personDecadeAnime}`,
        {
          malId,
          decade,
          limit,
          offset,
        }
      ),
      CacheTtl.Medium,
      async () =>
        (
          await personDecadeAnimeRepository.getAnimeInDecade(
            malId,
            decade,
            limit,
            offset
          )
        ).map(mapPersonCredit)
    )
  },
}
