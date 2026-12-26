/**
 * Playback-only read for the player's polling (no metadata cache).
 *
 * @module domains/anime/services/anime-episodes/playback-poll
 */
import { PRIMARY_SOURCE_WAIT_MS } from '@anime/constants'
import { episodeNotAired, episodeNotFound } from '@anime/errors'
import { animeEpisodesRepository } from '@anime/repositories/anime-episodes'
import type { AnimeEpisodePlaybackState } from '@anime/types/anime-episode.d-types'
import {
  isPlaybackPending,
  sourceRefresher,
} from '@streaming/services/source-refresh'
import { streamingService } from '@streaming/services/streaming'
import { assertAnimeExists, waitWithin } from '@anime/utils/anime-known'
import { isReleased, resolveEpisodeRelease } from '@anime/utils/episode-release'
import { buildPlaybackLanguages } from './playback-languages'
import { startResolveIfEmpty } from './playback-resolve'
import { loadReleaseContext } from './release-context'

export const loadEpisodePlaybackState = async (
  malId: number,
  number: number
): Promise<AnimeEpisodePlaybackState> => {
  const row = await animeEpisodesRepository.getEpisodeByNumber(malId, number)
  if (!row) {
    await assertAnimeExists(malId)
    throw episodeNotFound(malId, number)
  }
  // The anime floor (adult = missing) still applies to existing rows.
  const [, wasPending, context] = await Promise.all([
    assertAnimeExists(malId),
    isPlaybackPending(row.id),
    loadReleaseContext(malId),
  ])
  const release =
    context && resolveEpisodeRelease(context.facts, context.dated, row)
  // Refused before anything can search for sources.
  if (!isReleased(release ?? null, Date.now())) {
    throw episodeNotAired(malId, number)
  }
  // The scraper keeps late providers in memory and no longer stores them, so
  // while some are pending the poll asks it again; the answer lands in the
  // playback cache read just below. Bounded: past it, answer with what exists.
  if (wasPending) {
    await waitWithin(
      sourceRefresher.poll({
        malId,
        episodeNumber: number,
        episodeId: row.id,
      }),
      PRIMARY_SOURCE_WAIT_MS
    )
  }
  const started =
    !wasPending &&
    (await startResolveIfEmpty({
      malId,
      episodeNumber: number,
      episodeId: row.id,
    }))
  const [playback, pending] = await Promise.all([
    streamingService.getEpisodePlayback(row.id),
    wasPending ? isPlaybackPending(row.id) : false,
  ])
  return {
    playback: { ...playback, languages: buildPlaybackLanguages(playback) },
    pending: pending || started,
  }
}
