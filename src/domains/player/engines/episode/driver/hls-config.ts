/**
 * Tuned hls.js configuration for smooth VOD anime playback.
 *
 * @module domains/player/engines/episode/driver/hls-config
 */

/** Builds the hls.js config for a VOD attach starting at `startAt` seconds. */
export const buildHlsConfig = (startAt: number): Record<string, unknown> => ({
  startPosition: startAt || -1,
  maxBufferLength: 30,
  maxMaxBufferLength: 90,
  backBufferLength: 30,
  maxBufferHole: 0.8,
  nudgeOffset: 0.15,
  nudgeMaxRetry: 5,
  abrEwmaDefaultEstimate: 2_500_000,
  manifestLoadingTimeOut: 12_000,
  manifestLoadingMaxRetry: 2,
  manifestLoadingRetryDelay: 500,
  levelLoadingTimeOut: 12_000,
  levelLoadingMaxRetry: 2,
  levelLoadingRetryDelay: 500,
  fragLoadingTimeOut: 15_000,
  fragLoadingMaxRetry: 3,
  fragLoadingRetryDelay: 500,
  fragLoadingMaxRetryTimeout: 4_000,
})
