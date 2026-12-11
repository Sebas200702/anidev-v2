/**
 * Source-row loading with on-demand refresh for manifest requests.
 *
 * @module domains/streaming/services/streaming/source-row
 * @remarks
 * Provider links stored in `episode_source.src` expire. Two guards keep the
 * proxy on a live link without changing the client's signed URL (the row id
 * survives a refresh):
 *
 * 1. Before reading the row, wait (bounded) for the refresh the episode page
 *    load started, so the first manifest request already sees the new link.
 * 2. When the upstream still refuses the manifest, refresh the episode once
 *    (unless one ran within the cooldown) and retry with the new link.
 *
 * Sub-requests carry a sealed upstream URL in their path and never come
 * through here: refreshing the row cannot change that URL.
 */
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import {
  type EpisodeSourceRow,
  episodeSourceRepository,
} from '../../repositories/episode-source'
import { sourceRefresher } from '../source-refresh'

/**
 * Loads the manifest's source row after any in-flight refresh settled.
 *
 * @param sourceId - Serial `episode_source.id` the signature authorized
 * @returns The current row, or `undefined` when the id is unknown
 * @throws {InfraError} `DB_ERROR` when the lookup fails
 */
export const loadManifestSourceRow = async (
  sourceId: number
): Promise<EpisodeSourceRow | undefined> => {
  const row = await episodeSourceRepository.getEpisodeSourceById(sourceId)
  if (!row) return undefined
  if (!(await sourceRefresher.waitForPending(row.episodeId))) return row
  return (await episodeSourceRepository.getEpisodeSourceById(sourceId)) ?? row
}

const isUpstreamFailure = (error: unknown): boolean =>
  error instanceof InfraError && error.code === ErrorCodes.STREAM_UPSTREAM_ERROR

/** Refreshes the row's episode; returns the row only when its link changed. */
const refreshSourceRow = async (
  row: EpisodeSourceRow
): Promise<EpisodeSourceRow | undefined> => {
  const { id, src, episodeId, malId, episodeNumber } = row
  if (sourceRefresher.wasRefreshedRecently(episodeId)) return undefined
  const refreshed = await sourceRefresher.refresh({
    malId,
    episodeNumber,
    episodeId,
  })
  if (!refreshed) return undefined
  const fresh = await episodeSourceRepository.getEpisodeSourceById(id)
  return fresh && fresh.src !== src ? fresh : undefined
}

/**
 * Serves `row`, refreshing its link once when the upstream refuses it.
 *
 * @param row - Manifest source row
 * @param serve - Fetches and shapes the upstream response for a row
 * @returns What `serve` returns for the original or the refreshed row
 * @throws The original upstream error when no fresh link is available
 */
export const serveWithSourceRefresh = async <T>(
  row: EpisodeSourceRow,
  serve: (source: EpisodeSourceRow) => Promise<T>
): Promise<T> => {
  try {
    return await serve(row)
  } catch (error) {
    if (!isUpstreamFailure(error)) throw error
    const fresh = await refreshSourceRow(row)
    if (!fresh) throw error
    return serve(fresh)
  }
}
