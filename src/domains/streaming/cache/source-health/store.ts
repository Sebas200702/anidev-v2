/**
 * Cross-user source failure memory over Dragonfly.
 *
 * @module domains/streaming/cache/source-health/store
 * @remarks
 * Fail-open: a Dragonfly outage is logged and degrades to "no failures
 * known" (reads) or a no-op (writes); it never breaks playback.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import { SOURCE_FAILURE_TTL_SECONDS } from './constants'
import { buildFailureReportSeenKey, buildSourceFailureKey } from './keys'
import type { SourceFailureCounts } from './types'

/**
 * Records one failure of a source (`INCR` + `EXPIRE NX`).
 *
 * @remarks
 * The TTL is set only when the key is new, so repeated reports cannot keep
 * a healthy source demoted past one window.
 *
 * @param episodeId - Surrogate `episode.id`
 * @param sourceId - Serial `episode_source.id`
 */
export const markSourceFailed = async (
  episodeId: number,
  sourceId: number
): Promise<void> => {
  const key = buildSourceFailureKey(episodeId, sourceId)
  try {
    await redis
      .pipeline()
      .incr(key)
      .expire(key, SOURCE_FAILURE_TTL_SECONDS, 'NX')
      .exec()
  } catch (error) {
    logger.warn({ err: error }, 'Source health mark degraded (fail-open)')
  }
}

/**
 * Claims the right of one reporter to count a failure of one source.
 *
 * @param ip - Reporter IP
 * @param sourceId - Serial `episode_source.id`
 * @returns `true` when this is the first report in the window (or the store
 * is down: fail-open), `false` for a repeat
 */
export const claimFailureReport = async (
  ip: string,
  sourceId: number
): Promise<boolean> => {
  try {
    const result = await redis.set(
      buildFailureReportSeenKey(ip, sourceId),
      '1',
      'EX',
      SOURCE_FAILURE_TTL_SECONDS,
      'NX'
    )
    return result === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Source report dedupe degraded (fail-open)')
    return true
  }
}

/**
 * Reads the recent failure count of several sources in one round trip.
 *
 * @param episodeId - Surrogate `episode.id`
 * @param sourceIds - Candidate `episode_source.id`s
 * @returns Counts for sources with at least one failure; empty on any error
 */
export const getFailureCounts = async (
  episodeId: number,
  sourceIds: number[]
): Promise<SourceFailureCounts> => {
  const counts: SourceFailureCounts = new Map()
  if (sourceIds.length === 0) return counts
  try {
    const values = await redis.mget(
      sourceIds.map((sourceId) => buildSourceFailureKey(episodeId, sourceId))
    )
    sourceIds.forEach((sourceId, index) => {
      const count = Number(values[index])
      if (Number.isFinite(count) && count > 0) counts.set(sourceId, count)
    })
  } catch (error) {
    logger.warn({ err: error }, 'Source health read degraded (fail-open)')
    return new Map()
  }
  return counts
}
