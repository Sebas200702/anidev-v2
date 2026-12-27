/**
 * Helpers for the optimize-media pipeline.
 *
 * @module domains/media/utils/media-candidates/util
 */
import { InfraError } from '@shared/errors/app-error'
import {
  LARGEST_BACKDROP,
  MISSING_UPSTREAM_STATUSES,
  READABLE_LOGO,
} from '@media/constants'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'

/** A candidate fetched by the pipeline. */
export type FetchedMedia = {
  asset: MediaAsset
  buffer: Buffer
  /** A source before this one failed, and not because it is gone. */
  isAfterOutage?: boolean
}

/** Settings of a cached pick ({@link READABLE_LOGO}, {@link LARGEST_BACKDROP}). */
type PickSettings = { pickKeyPrefix: string; cacheTag: string }

/**
 * Cache key of a pick: one per entity, media slot kind and source filter,
 * shared by every width and quality.
 */
const pickKey =
  ({ pickKeyPrefix, cacheTag }: PickSettings) =>
  ({ entityType, entityId }: SemanticMediaPath, source?: string): string =>
    `${pickKeyPrefix}:${cacheTag}:${entityType}:${entityId}:${source ?? ''}`

/** Cache key of a title logo slot's readable pick. */
export const readableLogoKey = pickKey(READABLE_LOGO)

/** Cache key of a background slot's largest-variant pick. */
export const largestBackdropKey = pickKey(LARGEST_BACKDROP)

/**
 * Tells whether a fetch failure means the upstream asset no longer exists.
 *
 * @param error - Anything thrown by the fetch stage
 * @returns `true` for an {@link InfraError} carrying a 403/404/410 upstream status
 */
const isMissingUpstreamMedia = (error: unknown): boolean => {
  if (!(error instanceof InfraError)) return false
  const { details } = error
  if (typeof details !== 'object' || details == null) return false
  const { status } = details as { status?: unknown }
  return typeof status === 'number' && MISSING_UPSTREAM_STATUSES.has(status)
}

/**
 * Fetches several candidates at once, for picks that compare them.
 *
 * @returns The live ones in order, and the first outage (anything but
 * 403/404/410) if there was one
 */
export const fetchCandidateHead = async (
  head: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<{ live: FetchedMedia[]; outage?: unknown }> => {
  const settled = await Promise.allSettled(
    head.map(async (asset) => ({ asset, buffer: await fetchBuffer(asset.src) }))
  )
  const outage = settled.find(
    (result) =>
      result.status === 'rejected' && !isMissingUpstreamMedia(result.reason)
  )
  return {
    live: settled.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : []
    ),
    outage: outage?.status === 'rejected' ? outage.reason : undefined,
  }
}

/**
 * Fetches the first candidate that loads.
 *
 * @remarks Any failure moves on to the next candidate. When none loads, the
 * first outage (anything but 403/404/410: a 429, a 5xx, a timeout) is
 * rethrown so the route answers 503 and nothing is cached; when they are
 * all gone for good the caller serves the placeholder.
 * @param candidates - Assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @param outage - Outage already met by an earlier stage, rethrown the same way
 * @returns The fetched asset and its bytes, or `undefined` when all are gone
 * @throws The first outage when no candidate loads
 */
export const fetchFirstAvailable = async (
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>,
  outage?: unknown
): Promise<FetchedMedia | undefined> => {
  const [asset, ...rest] = candidates
  if (!asset) {
    if (outage !== undefined) throw outage
    return undefined
  }
  try {
    const buffer = await fetchBuffer(asset.src)
    return {
      asset,
      buffer,
      ...(outage !== undefined && { isAfterOutage: true }),
    }
  } catch (error) {
    const firstOutage =
      outage ?? (isMissingUpstreamMedia(error) ? undefined : error)
    return fetchFirstAvailable(rest, fetchBuffer, firstOutage)
  }
}

/** A pick made without comparing a variant that was down is a degraded one. */
export const markAfterOutage = (
  picked: FetchedMedia,
  outage: unknown
): FetchedMedia =>
  outage === undefined ? picked : { ...picked, isAfterOutage: true }
