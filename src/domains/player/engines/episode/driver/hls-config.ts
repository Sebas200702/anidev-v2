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
  // `maxBufferHole` keeps its default: with 0.8 a start close to the end of a
  // segment skipped that segment and playback hung in the hole.
  abrEwmaDefaultEstimate: 2_500_000,
  // `maxLoadTimeMs` stays long: a healthy segment on a slow connection may take
  // over 15 s. Few retries, so a dead server fails over soon.
  fragLoadPolicy: {
    default: {
      maxTimeToFirstByteMs: 15_000,
      maxLoadTimeMs: 120_000,
      timeoutRetry: { maxNumRetry: 1, retryDelayMs: 0, maxRetryDelayMs: 0 },
      errorRetry: {
        maxNumRetry: 3,
        retryDelayMs: 500,
        maxRetryDelayMs: 4_000,
      },
    },
  },
})
