/**
 * Dragonfly keys for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/keys
 */

/**
 * Cached playback (sources + subtitles) of one episode.
 *
 * @remarks `v2`: subtitles carry their provider. Entries written before it
 * are never read again and expire on their own (24 h).
 */
export const buildEpisodePlaybackKey = (episodeId: number): string =>
  `episode-playback:v2:${episodeId}`
