/**
 * The works behind one row of the positions list.
 *
 * @module domains/people/services/person-position/service
 */
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { peopleCacheKey, withPeopleCache } from '@people/cache/people-cache'
import { mapPersonCredit } from '@people/mappers/person'
import { personPositionCreditsRepository } from '@people/repositories/person-position-credits'
import type { PersonCredit } from '@people/types'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** Coordinates the cached position drill-down. */
export const personPositionService = {
  /**
   * Lists the works (anime, then manga by year) where a person holds one
   * position, newest first.
   *
   * @param malId - MyAnimeList person id
   * @param position - Position name as listed on the page
   * @param limit - Maximum works returned
   * @param offset - Works skipped (the page start)
   * @returns `{ value, isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  getCredits(
    malId: number,
    position: string,
    limit: number,
    offset = 0
  ): Promise<StaleResult<PersonCredit[]>> {
    return withPeopleCache(
      peopleCacheKey(
        'person',
        `position-credits:v${CACHE_VERSIONS.personPositionCredits}`,
        {
          malId,
          position,
          limit,
          offset,
        }
      ),
      CacheTtl.Medium,
      async () =>
        (
          await personPositionCreditsRepository.getPositionCredits(
            malId,
            position,
            limit,
            offset
          )
        ).map(mapPersonCredit)
    )
  },
}
