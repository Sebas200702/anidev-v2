/**
 * Dragonfly keys for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/keys
 */

import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Cached playback (sources + subtitles) of one episode.
 *
 * @remarks `v3` (`CACHE_VERSIONS.episodePlayback`): sources may carry their
 * own `skipTimes`. `v2` added the provider of each subtitle. Older entries are
 * never read again and expire on their own (24 h).
 */
export const buildEpisodePlaybackKey = (episodeId: number): string =>
  `episode-playback:v${CACHE_VERSIONS.episodePlayback}:${episodeId}`
