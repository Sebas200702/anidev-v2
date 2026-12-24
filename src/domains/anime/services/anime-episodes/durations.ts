/**
 * How long each source of one episode lasts.
 *
 * @module domains/anime/services/anime-episodes/durations
 */
import { episodeNotFound } from '@anime/errors'
import { animeEpisodesRepository } from '@anime/repositories/anime-episodes'
import { assertAnimeExists } from '@anime/utils/anime-known'
import { sourceDurationService } from '@streaming/services/source-duration'

export const loadEpisodeDurations = async (
  malId: number,
  number: number
): Promise<Record<string, number>> => {
  await assertAnimeExists(malId)
  const row = await animeEpisodesRepository.getEpisodeByNumber(malId, number)
  if (!row) throw episodeNotFound(malId, number)
  return sourceDurationService.ofEpisode(row.id)
}
