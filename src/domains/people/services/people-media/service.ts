/**
 * Stored images of a character or a person, as their gallery shows them.
 *
 * @module domains/people/services/people-media/service
 */
import type { AnimeMediaItem } from '@anime/types'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import { characterMediaRepository } from '@media/repositories/character-media'
import { staffMediaRepository } from '@media/repositories/staff-media'
import { peopleCacheKey, withPeopleCache } from '@people/cache/people-cache'
import { characterService } from '@people/services/character'
import { personService } from '@people/services/person'

const SOURCES = {
  character: {
    cache: 'character',
    getProfile: (malId: number) => characterService.getProfile(malId),
    getRows: (malId: number) =>
      characterMediaRepository.getMediaByCharacterId(malId),
  },
  staff: {
    cache: 'person',
    getProfile: (malId: number) => personService.getProfile(malId),
    getRows: (malId: number) => staffMediaRepository.getMediaByStaffId(malId),
  },
} as const

/** Cached read of the images of one character or person. */
export const peopleMediaService = {
  /**
   * @param entity - `character`, or `staff` (voice actors included)
   * @param malId - MyAnimeList id
   * @returns `{ value, isStale }` — one item per picture, preferred first
   * @throws {DomainError} When the profile does not exist or is hidden
   * @throws {InfraError} On database failure with no cached copy
   */
  async getGallery(
    entity: keyof typeof SOURCES,
    malId: number
  ): Promise<StaleResult<AnimeMediaItem[]>> {
    const { cache, getProfile, getRows } = SOURCES[entity]
    await getProfile(malId)
    return withPeopleCache(
      peopleCacheKey(cache, `media:v${CACHE_VERSIONS.peopleMedia}`, malId),
      CacheTtl.Medium,
      async () => mapEntityGallery(entity, malId, await getRows(malId))
    )
  },
}
