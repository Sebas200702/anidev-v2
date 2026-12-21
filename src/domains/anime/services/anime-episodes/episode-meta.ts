/**
 * Cached episode metadata shared by the episode reads.
 *
 * @module domains/anime/services/anime-episodes/episode-meta
 * @remarks
 * Resolved through {@link withStaleCache} with an empty playback shell: signed
 * playback URLs are never cached in Redis/Dragonfly.
 */
import { episodeNotFound } from '@anime/errors'
import { mapAnimeEpisodeDetail } from '@anime/mappers/anime-episode'
import { animeEpisodesCache } from '@anime/cache/anime-episodes'
import { animeEpisodesRepository } from '@anime/repositories/anime-episodes'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { assertAnimeExists } from '@anime/utils/anime-known'

/**
 * @param malId - Parent anime MAL ID
 * @param number - Episode number
 * @throws {AnimeNotFoundError} When the anime is missing
 * @throws {EpisodeNotFoundError} When the anime exists but the episode does not
 */
export const loadEpisodeMeta = (
  malId: number,
  number: number
): Promise<StaleResult<AnimeEpisodeDetail>> => {
  return animeEpisodesCache.episode.wrapStale(malId, number, async () => {
    await assertAnimeExists(malId)
    const row = await animeEpisodesRepository.getEpisodeByNumber(malId, number)
    if (row) return mapAnimeEpisodeDetail(row)
    throw episodeNotFound(malId, number)
  })
}
