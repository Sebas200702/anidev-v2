/**
 * Dragonfly keys for the source failure memory.
 *
 * @module domains/streaming/cache/source-health/keys
 */

/** Failure counter key for one source of one episode. */
export const buildSourceFailureKey = (
  episodeId: number,
  sourceId: string
): string => `src-fail:${episodeId}:${sourceId}`

/** Per-reporter dedupe key: one report per ip and source per TTL window. */
export const buildFailureReportSeenKey = (
  ip: string,
  sourceId: string
): string => `rl:stream-fail-seen:${ip}:${sourceId}`

/** Throttle key: one sub-request failure record per source per window. */
export const buildFailureRecordSlotKey = (sourceId: string): string =>
  `rl:stream-fail-record:${sourceId}`
