/**
 * Helpers for the anime-episodes service.
 *
 * @module domains/anime/services/anime-episodes/helpers
 */
import { animeNotFound } from '@anime/errors'
import { animeRepository } from '@anime/repositories/anime'

/**
 * Throws `ANIME_NOT_FOUND` when no visible anime row exists for `malId`.
 *
 * @remarks
 * Also the parental `safe` floor: an adult anime is treated as missing. Called
 * inside cache-miss `compute` paths only, so cached reads pay no extra query.
 *
 * @throws {AnimeNotFoundError} When the anime row is missing
 * @throws {InfraError} On database failure
 */
export const assertAnimeExists = async (malId: number): Promise<void> => {
  const anime = await animeRepository.getAnimeByMalId(malId)
  if (!anime) throw animeNotFound(malId)
}
