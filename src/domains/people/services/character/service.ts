/**
 * Character use cases: search, profile and appearances.
 *
 * @module domains/people/services/character/service
 */
import { CHARACTER_SEARCH_CACHE_VIEW } from '@people/constants'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import {
  peopleCacheKey,
  peopleSearchCacheArgs,
  withPeopleCache,
} from '@people/cache/people-cache'
import { characterNotFound } from '@people/errors'
import {
  mapCharacterAppearance,
  mapCharacterCard,
  mapCharacterProfile,
} from '@people/mappers/character'
import { characterAppearancesRepository } from '@people/repositories/character-appearances'
import { characterProfileRepository } from '@people/repositories/character-profile'
import { characterSearchRepository } from '@people/repositories/character-search'
import { searchTotal } from './search-total'
import type {
  AppearanceCounts,
  CharacterAppearance,
  CharacterCard,
  CharacterProfile,
  CharacterSearchQuery,
  PeoplePage,
} from '@people/types'
import { CACHE_VERSIONS } from '@lib/cache/versions'

type Page<T> = { list: T[]; total: number }
/** Coordinates the cached character reads. */
export const characterService = {
  /**
   * Searches characters by name or by the title of a non-adult anime or
   * manga they appear in, closest name first, then main roles and the most
   * popular work. Without a query it browses every character, most
   * favorited first. `role` (cast role in a non-adult anime) and `language`
   * (dub language of a voice actor) narrow the list and its total; `sort`
   * picks `relevance` (default), `favorites` or `name`.
   *
   * @param query - Validated `{ query?, role?, language?, sort?, page, limit }`
   * @returns `{ value: { list, total }, isStale }`
   * @throws {InfraError} On database failure with no cached copy
   */
  search(
    query: CharacterSearchQuery
  ): Promise<StaleResult<Page<CharacterCard>>> {
    const { query: text, role, language } = query
    return withPeopleCache(
      peopleCacheKey(
        'character',
        CHARACTER_SEARCH_CACHE_VIEW,
        peopleSearchCacheArgs(query)
      ),
      CacheTtl.Medium,
      async () => {
        const [rows, total] = await Promise.all([
          characterSearchRepository.search(query),
          searchTotal({ query: text, role, language }),
        ])
        return { list: rows.map(mapCharacterCard), total }
      }
    )
  },

  /**
   * Checks whether a non-provisional character exists in the catalog.
   *
   * @param malId - MyAnimeList character id
   * @returns `true` when the character exists and is eligible for public use
   */
  async exists(malId: number): Promise<boolean> {
    const row = await characterProfileRepository.getCharacter(malId)
    return Boolean(row)
  },

  /**
   * Loads a character profile with its voice actors.
   *
   * @param malId - MyAnimeList character id
   * @returns `{ value, isStale }`
   * @throws {DomainError} `CHARACTER_NOT_FOUND` (missing or provisional)
   * @throws {InfraError} On database failure with no cached copy
   */
  getProfile(malId: number): Promise<StaleResult<CharacterProfile>> {
    return withPeopleCache(
      peopleCacheKey(
        'character',
        `profile:v${CACHE_VERSIONS.characterProfile}`,
        malId
      ),
      CacheTtl.Long,
      async () => {
        const row = await characterProfileRepository.getCharacter(malId)
        if (!row) throw characterNotFound(malId)
        const voices = await characterProfileRepository.getVoiceActors(malId)
        return mapCharacterProfile(row, voices)
      }
    )
  },

  /**
   * Lists the works where a character appears.
   *
   * @param malId - MyAnimeList character id
   * @param page - Pagination
   * @returns `{ value: { list, total }, isStale }`
   * @throws {DomainError} `CHARACTER_NOT_FOUND`
   * @throws {InfraError} On database failure with no cached copy
   */
  async getAppearances(
    malId: number,
    page: PeoplePage
  ): Promise<StaleResult<Page<CharacterAppearance>>> {
    await characterService.getProfile(malId)
    return withPeopleCache(
      peopleCacheKey(
        'character',
        `appearances:v${CACHE_VERSIONS.characterAppearances}`,
        { malId, ...page }
      ),
      CacheTtl.Medium,
      async () => {
        const [rows, total] = await Promise.all([
          characterAppearancesRepository.getAppearances(malId, page),
          characterAppearancesRepository.count(malId),
        ])
        return { list: rows.map(mapCharacterAppearance), total }
      }
    )
  },

  /**
   * Counts the works a character appears in, per medium.
   *
   * @param malId - MyAnimeList character id
   * @returns `{ value: { anime, manga }, isStale }`
   * @throws {DomainError} `CHARACTER_NOT_FOUND`
   * @throws {InfraError} On database failure with no cached copy
   */
  async getAppearanceCounts(
    malId: number
  ): Promise<StaleResult<AppearanceCounts>> {
    await characterService.getProfile(malId)
    return withPeopleCache(
      peopleCacheKey('character', 'appearance-counts', malId),
      CacheTtl.Medium,
      () => characterAppearancesRepository.countByMedium(malId)
    )
  },
}
