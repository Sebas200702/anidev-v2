/**
 * Episode detail with freshly minted playback and bounded source refresh.
 *
 * @module domains/anime/services/anime-episodes/episode-detail
 */
import { PRIMARY_SOURCE_WAIT_MS } from '@anime/constants'
import { episodeNotAired } from '@anime/errors'
import type { AnimeEpisodeDetail } from '@anime/types'
import type { StaleResult } from '@lib/cache/cache-store-types'
import {
  isPlaybackPending,
  sourceRefresher,
} from '@streaming/services/source-refresh'
import { streamingService } from '@streaming/services/streaming'
import { waitWithin } from '@anime/utils/anime-known'
import { isReleased } from '@anime/utils/episode-release'
import { loadEpisodeMeta } from './episode-meta'
import { buildPlaybackLanguages } from './playback-languages'

export const loadEpisodeDetail = async (
  malId: number,
  number: number,
  options?: { refresh?: boolean }
): Promise<StaleResult<AnimeEpisodeDetail>> => {
  const { value: episode, isStale } = await loadEpisodeMeta(malId, number)
  if (!isReleased(episode.release, Date.now())) {
    throw episodeNotAired(malId, number)
  }

  let playback = await streamingService.getEpisodePlayback(episode.id)
  const hasSources = playback.sub.length > 0 || playback.dub.length > 0
  const target = { malId, episodeNumber: number, episodeId: episode.id }
  let hasTimedOut = false

  // Sources are cached for a day. Cached sources are served as they are and
  // an aging entry is renewed silently behind the response (never awaited,
  // never surfaced); a link that dies anyway is re-resolved by the stream
  // proxy before it answers. Only a forced refresh or an empty cache waits.
  if (hasSources && !options?.refresh) {
    sourceRefresher.refreshIfStale(target).catch(() => undefined)
  }
  if (options?.refresh || !hasSources) {
    // Refs survive the refresh: URLs signed now serve the fresh link, and
    // the stream proxy waits for this refresh before reading the source. The
    // wait is bounded; the refresh itself keeps running past it.
    const outcome = await waitWithin(
      sourceRefresher.refresh(target),
      PRIMARY_SOURCE_WAIT_MS
    )
    if (outcome.timedOut) hasTimedOut = true
    else if (outcome.value) {
      playback = await streamingService.getEpisodePlayback(episode.id)
    }
  }

  const playbackPending = hasTimedOut || (await isPlaybackPending(episode.id))

  return {
    value: {
      ...episode,
      playback: { ...playback, languages: buildPlaybackLanguages(playback) },
      playbackPending,
    },
    isStale,
  }
}

/** Metadata for the watch page; keeps the playback endpoint fed (not awaited). */
export const loadEpisodeForPage = async (
  malId: number,
  number: number
): Promise<StaleResult<AnimeEpisodeDetail>> => {
  const result = await loadEpisodeMeta(malId, number)
  if (!isReleased(result.value.release, Date.now())) return result
  const target = { malId, episodeNumber: number, episodeId: result.value.id }
  const hasSources = await streamingService.hasEpisodeSources(result.value.id)
  void (hasSources
    ? sourceRefresher.refreshInBackground(target)
    : sourceRefresher.refresh(target))
  return result
}
