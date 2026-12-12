/**
 * Dragonfly keys for the episode playback cache.
 *
 * @module domains/streaming/cache/episode-playback/keys
 */

/** Cached playback (sources + subtitles) of one episode. */
export const buildEpisodePlaybackKey = (episodeId: number): string =>
  `episode-playback:${episodeId}`
