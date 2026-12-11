/**
 * Dragonfly keys for the source failure memory.
 *
 * @module domains/streaming/cache/source-health/keys
 */

/** Failure counter key for one source of one episode. */
export const buildSourceFailureKey = (
  episodeId: number,
  sourceId: number
): string => `src-fail:${episodeId}:${sourceId}`
