/**
 * Helpers for the optimize-media pipeline.
 *
 * @module domains/media/services/optimize-media/helpers
 */
import { InfraError } from '@shared/errors/app-error'
import { MISSING_UPSTREAM_STATUSES, READABLE_LOGO } from '@media/constants'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'

/**
 * Cache key of a title logo slot's readable pick: one per entity and source
 * filter, shared by every width and quality.
 */
export const readableLogoKey = (
  { entityType, entityId }: SemanticMediaPath,
  source?: string
): string =>
  `${READABLE_LOGO.pickKeyPrefix}:${READABLE_LOGO.cacheTag}:${entityType}:${entityId}:${source ?? ''}`

/**
 * Tells whether a fetch failure means the upstream asset no longer exists.
 *
 * @param error - Anything thrown by the fetch stage
 * @returns `true` for an {@link InfraError} carrying a 403/404/410 upstream status
 */
export const isMissingUpstreamMedia = (error: unknown): boolean => {
  if (!(error instanceof InfraError)) return false
  const { details } = error
  if (typeof details !== 'object' || details == null) return false
  const { status } = details as { status?: unknown }
  return typeof status === 'number' && MISSING_UPSTREAM_STATUSES.has(status)
}

/**
 * Fetches the first candidate whose upstream still exists.
 *
 * @remarks A 403/404/410 moves on to the next candidate; any other failure (an
 * outage, a timeout) is rethrown so the route keeps answering 503.
 * @param candidates - Assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The fetched asset and its bytes, or `undefined` when all are gone
 */
export const fetchFirstAvailable = async (
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<{ asset: MediaAsset; buffer: Buffer } | undefined> => {
  const [asset, ...rest] = candidates
  if (!asset) return undefined
  try {
    return { asset, buffer: await fetchBuffer(asset.src) }
  } catch (error) {
    if (!isMissingUpstreamMedia(error)) throw error
    return fetchFirstAvailable(rest, fetchBuffer)
  }
}
