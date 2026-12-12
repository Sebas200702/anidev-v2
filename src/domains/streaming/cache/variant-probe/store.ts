/**
 * Per-source variant probe results over Dragonfly.
 *
 * @module domains/streaming/cache/variant-probe/store
 * @remarks
 * Fail-open: a Dragonfly outage is logged and degrades to "not probed yet"
 * (reads) or a no-op (writes); it never breaks playback.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import type { SiblingCandidate } from '../../playlist/quality/types'
import { VARIANT_PROBE_TTL_SECONDS } from './constants'
import { buildVariantProbeKey } from './keys'
import type { VariantProbeEntry } from './types'

/**
 * Reads the cached probe result of a source.
 *
 * @param sourceId - Serial `episode_source.id`
 * @param baseUrl - Media playlist URL being probed now
 * @returns The siblings (possibly empty), or `undefined` when nothing valid is
 * cached: absent, stale for another URL, malformed, or the store is down
 */
export const getProbeResult = async (
  sourceId: number,
  baseUrl: string
): Promise<SiblingCandidate[] | undefined> => {
  try {
    const raw = await redis.get(buildVariantProbeKey(sourceId))
    if (!raw) return undefined
    const entry = JSON.parse(raw) as VariantProbeEntry
    return entry.baseUrl === baseUrl && Array.isArray(entry.siblings)
      ? entry.siblings
      : undefined
  } catch (error) {
    logger.warn({ err: error }, 'Variant probe read degraded (fail-open)')
    return undefined
  }
}

/**
 * Stores the probe result of a source (negative results included).
 *
 * @param sourceId - Serial `episode_source.id`
 * @param baseUrl - Media playlist URL the probe started from
 * @param siblings - Siblings that answered
 */
export const setProbeResult = async (
  sourceId: number,
  baseUrl: string,
  siblings: SiblingCandidate[]
): Promise<void> => {
  try {
    const entry: VariantProbeEntry = { baseUrl, siblings }
    await redis.set(
      buildVariantProbeKey(sourceId),
      JSON.stringify(entry),
      'EX',
      VARIANT_PROBE_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Variant probe write degraded (fail-open)')
  }
}
