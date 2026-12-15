/**
 * Application service for anime character data.
 *
 * @module domains/anime/services/anime-characters/service
 */
import { animeCharacterRepository } from '@anime/repositories/anime-characters'
import { characterRepository } from '@anime/repositories/character'
import { characterStaffRepository } from '@anime/repositories/character-staff'
import { animeCharacterCache } from '@anime/cache/anime-character'
import { staffRepository } from '@anime/repositories/staff'
import { mapAnimeCharacters } from '@anime/mappers/anime-character'
import { PROVISIONAL_CHARACTER_NAME_PREFIX } from '@anime/constants'
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import type { StaleResult } from '@lib/cache/cache-store-types'
import type { AnimeCharacter } from '@anime/types'
import {
  assertAnimeExists,
  type AnimeKnownOptions,
} from '../anime-episodes/helpers'

/**
 * Coordinates repository access, mapping, and caching for anime characters.
 *
 * @remarks
 * **Pipeline:** `anime:characters:{animeId}` → join refs → characters + voice
 * relations (parallel) → staff by voice IDs → `mapAnimeCharacters`
 *
 * **Cache TTL:** {@link CacheTtl.Long} (86400 s)
 *
 * @see {@link animeCharacterCache}
 * @see {@link mapAnimeCharacters}
 */
export const animeCharacterService = {
  /**
   * Loads characters and voice actors for an anime, using cache when available.
   *
   * @param animeId - Parent anime MAL ID
   * @param options - `animeKnown` skips the existence check on a cache miss
   * @returns `{ value, isStale }` — {@link AnimeCharacter}[] ordered by join
   * table iteration, plus a stale flag
   *
   * @throws {Error} From mapper if a join references a missing character row
   * @throws {InfraError} On repository failures
   *
   * @example
   * ```typescript
   * const { value: cast, isStale } =
   *   await animeCharacterService.getAnimeCharacters(5114)
   * ```
   */
  async getAnimeCharacters(
    animeId: number,
    options?: AnimeKnownOptions
  ): Promise<StaleResult<AnimeCharacter[]>> {
    return withStaleCache({
      key: animeCharacterCache.key(animeId),
      staleKey: `${animeCharacterCache.key(animeId)}:stale`,
      getCache: () => animeCharacterCache.get(animeId),
      getStaleCache: (key) => cacheGet<AnimeCharacter[]>(key),
      setCache: (_, value) => animeCharacterCache.set(animeId, value),
      setStaleCache: (key, value) =>
        cacheSet(key, value, { ttlSeconds: CacheTtl.Stale }),
      compute: async () => {
        if (!options?.animeKnown) await assertAnimeExists(animeId)

        const allRefs =
          await animeCharacterRepository.getCharacterRefsByAnimeId(animeId)

        const [allCharacters, voiceRelations] = await Promise.all([
          characterRepository.getManyByMalIds(
            allRefs.map((r) => r.characterId)
          ),
          characterStaffRepository.getVoicesByCharacterIds(
            allRefs.map((r) => r.characterId)
          ),
        ])

        // Placeholder names never reach the app: drop them and their refs.
        const provisionalIds = new Set(
          allCharacters
            .filter((c) => c.name.startsWith(PROVISIONAL_CHARACTER_NAME_PREFIX))
            .map((c) => c.malId)
        )
        const refs = allRefs.filter((r) => !provisionalIds.has(r.characterId))
        const characters = allCharacters.filter(
          (c) => !provisionalIds.has(c.malId)
        )

        const staffIds = [...new Set(voiceRelations.map((v) => v.staffId))]

        const staff = await staffRepository.getManyByMalIds(staffIds)

        return mapAnimeCharacters({
          refs,
          characters,
          voiceRelations,
          staff,
        })
      },
    })
  },
}
