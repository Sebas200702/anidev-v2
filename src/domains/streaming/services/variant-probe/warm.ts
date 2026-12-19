/**
 * Background warm-up of the variant probe cache.
 *
 * @module domains/streaming/services/variant-probe/warm
 * @remarks
 * The manifest request never waits for a probe. On a cache miss it serves the
 * original playlist and starts one probe here; the next request finds the
 * result cached and gets the synthesized master.
 */
import { setProbeResult } from '@streaming/cache/variant-probe'
import type { SiblingCandidate } from '@streaming/playlist/quality'
import { VARIANT_PROBE_RETRY_COOLDOWN_MS } from './constants'
import { probeSiblings } from './probe'
import type { HeadFetch } from './types'

const inFlight = new Map<string, Promise<void>>()
const retryAfter = new Map<string, number>()

const forgetExpiredRetries = (now: number): void => {
  for (const [sourceId, at] of retryAfter) {
    if (at <= now) retryAfter.delete(sourceId)
  }
}

const runProbe = async (
  sourceId: string,
  mediaUrl: string,
  candidates: readonly SiblingCandidate[],
  headFetch: HeadFetch
): Promise<void> => {
  const { alive, complete } = await probeSiblings(
    candidates,
    headFetch,
    mediaUrl
  )
  if (!complete) {
    retryAfter.set(sourceId, Date.now() + VARIANT_PROBE_RETRY_COOLDOWN_MS)
    return
  }
  await setProbeResult(
    sourceId,
    mediaUrl,
    alive.map(({ height }) => height)
  )
}

/**
 * Probes the siblings of a source once at a time and caches the answer.
 *
 * @remarks Single-flight per source: concurrent manifest requests share one
 * probe. An incomplete probe (timeouts, transient errors) is not cached and
 * is retried only after a cooldown. Never rejects.
 *
 * @param sourceId - Composite source ref
 * @param mediaUrl - URL of the known media playlist
 * @param candidates - Predicted sibling URLs
 * @param headFetch - HEAD transport
 * @returns A promise that settles when the probe is done (callers may ignore it)
 */
export const warmProbeCache = (
  sourceId: string,
  mediaUrl: string,
  candidates: readonly SiblingCandidate[],
  headFetch: HeadFetch
): Promise<void> => {
  const running = inFlight.get(sourceId)
  if (running) return running
  const now = Date.now()
  forgetExpiredRetries(now)
  if (retryAfter.has(sourceId)) return Promise.resolve()
  const task = runProbe(sourceId, mediaUrl, candidates, headFetch)
    .catch(() => undefined)
    .finally(() => inFlight.delete(sourceId))
  inFlight.set(sourceId, task)
  return task
}
