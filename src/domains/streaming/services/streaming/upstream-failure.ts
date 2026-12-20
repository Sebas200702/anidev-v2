/**
 * Feeds stream sub-request upstream failures into the source health memory.
 *
 * @module domains/streaming/services/streaming/upstream-failure
 * @remarks
 * A source whose master playlist answers but whose segment CDN is dead would
 * never be demoted otherwise. Only real upstream failures count: 5xx, a dead
 * link (403/404/410), timeouts and network errors. Other 4xx, our own content
 * validation and client aborts never count. Recording is throttled per source
 * and fails open. Recovery needs no explicit success write: failure marks
 * expire after `SOURCE_FAILURE_TTL_SECONDS`.
 */
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { logger } from '@utils/logger-util'
import {
  claimFailureRecordSlot,
  markSourceFailed,
} from '@streaming/cache/source-health'
import type { EpisodeSourceRow } from '@streaming/repositories/episode-source'
import {
  DEAD_LINK_STATUSES,
  UPSTREAM_FAILURE_RECORD_WINDOW_SECONDS,
} from './constants'

/** A client/caller abort; a `TimeoutError` is the upstream's fault. */
const isAbort = (value: unknown): boolean =>
  value instanceof Error && value.name === 'AbortError'

/** Whether `error` says the upstream (not the client) is failing. */
export const isCountableUpstreamFailure = (error: unknown): boolean => {
  if (
    !(error instanceof InfraError) ||
    error.code !== ErrorCodes.STREAM_UPSTREAM_ERROR
  ) {
    return false
  }
  if (isAbort(error.cause)) return false
  const details = (error.details ?? {}) as {
    status?: unknown
    reason?: unknown
  }
  if (typeof details.status === 'number') {
    return details.status >= 500 || DEAD_LINK_STATUSES.has(details.status)
  }
  return details.reason === undefined
}

/**
 * Records a source failure when `error` is a countable upstream failure.
 *
 * @remarks
 * Never throws: the caller rethrows the original error untouched.
 *
 * @param episodeId - Surrogate `episode.id` owning the source
 * @param sourceId - Source ref
 * @param error - The error thrown by the sub-request
 * @param signal - The client request's abort signal
 */
export const recordUpstreamFailure = async (
  episodeId: number,
  sourceId: string,
  error: unknown,
  signal?: AbortSignal
): Promise<void> => {
  if (signal?.aborted || !isCountableUpstreamFailure(error)) return
  try {
    const claimed = await claimFailureRecordSlot(
      sourceId,
      UPSTREAM_FAILURE_RECORD_WINDOW_SECONDS
    )
    if (claimed) await markSourceFailed(episodeId, sourceId)
  } catch (recordError) {
    logger.warn({ err: recordError }, 'Upstream failure record skipped')
  }
}

/**
 * Runs `serve` for a sub-request row and records a countable upstream failure
 * before rethrowing the original error.
 *
 * @param row - Source row of the sub-request
 * @param signal - The client request's abort signal
 * @param serve - Fetches and shapes the upstream response
 */
export const withUpstreamFailureRecording = async <T>(
  row: EpisodeSourceRow,
  signal: AbortSignal,
  serve: (source: EpisodeSourceRow) => Promise<T>
): Promise<T> => {
  try {
    return await serve(row)
  } catch (error) {
    await recordUpstreamFailure(row.episodeId, row.id, error, signal)
    throw error
  }
}
