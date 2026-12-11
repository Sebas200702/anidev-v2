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

/** Per-reporter dedupe key: one report per ip and source per TTL window. */
export const buildFailureReportSeenKey = (
  ip: string,
  sourceId: number
): string => `rl:stream-fail-seen:${ip}:${sourceId}`
