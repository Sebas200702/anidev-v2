/**
 * Per-source variant probe results over Dragonfly.
 *
 * @module domains/streaming/cache/variant-probe/store
 * @remarks
 * Fail-open: a Dragonfly outage or slow read degrades to "not probed yet"
 * (reads) or a no-op (writes); it never breaks playback. Warnings are
 * rate-limited.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  VARIANT_PROBE_NEGATIVE_TTL_SECONDS,
  VARIANT_PROBE_READ_TIMEOUT_MS,
  VARIANT_PROBE_TTL_SECONDS,
  VARIANT_PROBE_WARN_INTERVAL_MS,
} from './constants'
import { buildVariantProbeKey, toProbeBase } from './keys'
import { type VariantProbeEntry, variantProbeEntrySchema } from './types'

let lastWarnAt = 0

const warnDegraded = (error: unknown, message: string): void => {
  const now = Date.now()
  if (now - lastWarnAt < VARIANT_PROBE_WARN_INTERVAL_MS) return
  lastWarnAt = now
  logger.warn({ err: error }, message)
}

const readWithDeadline = (key: string): Promise<string | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error('variant probe read timed out')),
      VARIANT_PROBE_READ_TIMEOUT_MS
    )
  })
  return Promise.race([redis.get(key), deadline]).finally(() =>
    clearTimeout(timer)
  )
}

/**
 * Reads the cached probe result of a source.
 *
 * @param sourceId - Serial `episode_source.id`
 * @param mediaUrl - Media playlist URL being probed now
 * @returns The sibling heights (possibly empty), or `undefined` when nothing
 * valid is cached: absent, stale for another origin+path, malformed, slow, or
 * the store is down
 */
export const getProbeResult = async (
  sourceId: number,
  mediaUrl: string
): Promise<number[] | undefined> => {
  try {
    const raw = await readWithDeadline(buildVariantProbeKey(sourceId))
    if (!raw) return undefined
    const parsed = variantProbeEntrySchema.safeParse(JSON.parse(raw))
    return parsed.success && parsed.data.base === toProbeBase(mediaUrl)
      ? parsed.data.heights
      : undefined
  } catch (error) {
    warnDegraded(error, 'Variant probe read degraded (fail-open)')
    return undefined
  }
}

/**
 * Stores the probe result of a source.
 *
 * @remarks Siblings found live for the long TTL; "none found" for a short one.
 * Callers do not store an incomplete probe (a candidate threw or timed out).
 *
 * @param sourceId - Serial `episode_source.id`
 * @param mediaUrl - Media playlist URL the probe started from
 * @param heights - Sibling heights that answered
 */
export const setProbeResult = async (
  sourceId: number,
  mediaUrl: string,
  heights: number[]
): Promise<void> => {
  try {
    const entry: VariantProbeEntry = { base: toProbeBase(mediaUrl), heights }
    await redis.set(
      buildVariantProbeKey(sourceId),
      JSON.stringify(entry),
      'EX',
      heights.length > 0
        ? VARIANT_PROBE_TTL_SECONDS
        : VARIANT_PROBE_NEGATIVE_TTL_SECONDS
    )
  } catch (error) {
    warnDegraded(error, 'Variant probe write degraded (fail-open)')
  }
}
