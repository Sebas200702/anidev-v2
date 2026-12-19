/**
 * Records source failures against the episode that owns the source.
 *
 * @module domains/streaming/services/source-health/service
 */
import {
  claimFailureReport,
  markSourceFailed,
} from '@streaming/cache/source-health'
import { streamSourceNotFound } from '@streaming/errors'
import { episodeSourceRepository } from '@streaming/repositories/episode-source'

/**
 * Marks a source as failed for every user.
 *
 * @param sourceId - Source ref (already authorized by a valid
 * signature)
 * @throws {DomainError} `STREAM_SOURCE_NOT_FOUND` when the row is gone
 * @throws {InfraError} when the lookup fails
 */
export const recordSourceFailure = async (sourceId: string): Promise<void> => {
  const row = await episodeSourceRepository.getEpisodeSourceById(sourceId)
  if (!row) throw streamSourceNotFound({ sourceId })
  await markSourceFailed(row.episodeId, sourceId)
}

/**
 * Records a client-reported failure, counting one report per IP and source
 * per TTL window.
 *
 * @param sourceId - Source ref (signature already verified)
 * @param ip - Reporter IP
 * @throws {DomainError} `STREAM_SOURCE_NOT_FOUND` when the row is gone
 */
export const recordReportedFailure = async (
  sourceId: string,
  ip: string
): Promise<void> => {
  if (!(await claimFailureReport(ip, sourceId))) return
  await recordSourceFailure(sourceId)
}
