/**
 * Dragonfly keys for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/keys
 */

import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Cached playback (sources + subtitles) of one episode.
 *
 * @remarks `v2` (`CACHE_VERSIONS.episodePlayback`): subtitles carry their provider. Entries written before it
 * are never read again and expire on their own (24 h).
 */
export const buildEpisodePlaybackKey = (episodeId: number): string =>
  `episode-playback:v${CACHE_VERSIONS.episodePlayback}:${episodeId}`
