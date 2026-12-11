/**
 * Records source failures against the episode that owns the source.
 *
 * @module domains/streaming/services/source-health/service
 */
import { markSourceFailed } from '../../cache/source-health'
import { streamSourceNotFound } from '../../errors'
import { episodeSourceRepository } from '../../repositories/episode-source'

/**
 * Marks a source as failed for every user.
 *
 * @param sourceId - Serial `episode_source.id` (already authorized by a valid
 * signature)
 * @throws {DomainError} `STREAM_SOURCE_NOT_FOUND` when the row is gone
 * @throws {InfraError} `DB_ERROR` when the lookup fails
 */
export const recordSourceFailure = async (sourceId: number): Promise<void> => {
  const row = await episodeSourceRepository.getEpisodeSourceById(sourceId)
  if (!row) throw streamSourceNotFound({ sourceId })
  await markSourceFailed(row.episodeId, sourceId)
}
