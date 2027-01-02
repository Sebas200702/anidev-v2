/**
 * Source-row loading with on-demand refresh for manifest requests.
 *
 * @module domains/streaming/services/streaming/source-row
 * @remarks
 * Provider links in the cached sources expire. Two guards keep the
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
import { episodeCoordinatesRepository } from '@streaming/repositories/episode-coordinates'
import {
  type EpisodeSourceRow,
  episodeSourceRepository,
} from '@streaming/repositories/episode-source'
import { parseSourceRef } from '@streaming/source-ref'
import { sourceRefresher } from '@streaming/services/source-refresh'

/**
 * Resolves the episode again when a ref's cached playback is gone (TTL, a
 * Dragonfly restart, another instance wrote it). A resolve already in flight
 * is awaited instead of starting another, and a recent attempt is not
 * repeated, so a flood of segment requests cannot stampede the scraper.
 *
 * @returns The source row, or `undefined` when it cannot be recovered
 */
const recoverSourceRow = async (
  sourceId: string
): Promise<EpisodeSourceRow | undefined> => {
  const parts = parseSourceRef(sourceId)
  if (!parts) return undefined
  const { episodeId } = parts
  if (await sourceRefresher.waitForPending(episodeId)) {
    return episodeSourceRepository.getEpisodeSourceById(sourceId)
  }
  if (sourceRefresher.wasRefreshedRecently(episodeId)) return undefined
  const coordinates =
    await episodeCoordinatesRepository.getByEpisodeId(episodeId)
  if (!coordinates) return undefined
  await sourceRefresher.resolveAll(coordinates)
  return episodeSourceRepository.getEpisodeSourceById(sourceId)
}

/**
 * Loads a source row for a sealed sub-request (segment, key, subtitle),
 * resolving the episode again when it fell out of the cache.
 *
 * @param sourceId - Source ref the signature authorized
 * @returns The row, or `undefined` when the ref is unknown or unrecoverable
 */
export const loadSubRequestSourceRow = async (
  sourceId: string
): Promise<EpisodeSourceRow | undefined> =>
  (await episodeSourceRepository.getEpisodeSourceById(sourceId)) ??
  recoverSourceRow(sourceId)

/**
 * Loads the manifest's source row after any in-flight refresh settled.
 *
 * @param sourceId - Source ref the signature authorized
 * @returns The current row, or `undefined` when the ref is unknown and the
 * episode could not be resolved again
 */
export const loadManifestSourceRow = async (
  sourceId: string
): Promise<EpisodeSourceRow | undefined> => {
  const row = await episodeSourceRepository.getEpisodeSourceById(sourceId)
  if (!row) return recoverSourceRow(sourceId)
  if (!(await sourceRefresher.waitForPending(row.episodeId))) return row
  return (await episodeSourceRepository.getEpisodeSourceById(sourceId)) ?? row
}

const isUpstreamFailure = (error: unknown): boolean =>
  error instanceof InfraError && error.code === ErrorCodes.STREAM_UPSTREAM_ERROR

/**
 * Renews the row's episode silently; returns the row only when its link
 * changed. A failed refresh is not an error here: the caller decides.
 */
const refreshSourceRow = async (
  row: EpisodeSourceRow
): Promise<EpisodeSourceRow | undefined> => {
  const { id, src, episodeId, malId, episodeNumber } = row
  // A recent attempt (here or on another instance) may already have stored a
  // newer link, so the cache is always re-read; only the scraper call is gated.
  if (!sourceRefresher.wasRefreshedRecently(episodeId)) {
    // Complete and forced: the refused link's provider may not be among the
    // first ones to answer, and a partial answer would leave it dead.
    await sourceRefresher.resolveAll({ malId, episodeNumber, episodeId }, true)
  }
  const fresh = await episodeSourceRepository.getEpisodeSourceById(id)
  return fresh && fresh.src !== src ? fresh : undefined
}

/**
 * Serves `row`, refreshing its link once when the upstream refuses it.
 *
 * @param row - Manifest source row
 * @param serve - Fetches and shapes the upstream response for a row
 * @param signal - The client request's abort signal: a viewer who left is not
 * an upstream failure, so nothing is refreshed
 * @returns What `serve` returns for the original or the refreshed row
 * @throws The original upstream error when no fresh link is available
 */
export const serveWithSourceRefresh = async <T>(
  row: EpisodeSourceRow,
  serve: (source: EpisodeSourceRow) => Promise<T>,
  signal?: AbortSignal
): Promise<T> => {
  try {
    return await serve(row)
  } catch (error) {
    if (signal?.aborted || !isUpstreamFailure(error)) throw error
    const fresh = await refreshSourceRow(row)
    if (!fresh) throw error
    return serve(fresh)
  }
}
