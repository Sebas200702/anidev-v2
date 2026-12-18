/**
 * Shared edge-warm state over Dragonfly.
 *
 * @module domains/streaming/cache/edge-warm/store
 * @remarks
 * Fail-safe: a Dragonfly outage reads as "not warm" and "lock not claimed",
 * so the viewer keeps the direct URL and no instance warms blindly; writes
 * degrade to no-ops. It never breaks playback.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import { EDGE_WARM_LOCK_TTL_SECONDS } from './constants'
import { buildEdgeWarmKey, buildEdgeWarmLockKey } from './keys'

/**
 * @param sourceId - Source ref
 * @param expiry - Unix-seconds expiry of the `full` URL
 * @returns `true` when the edge is known to hold the whole object
 */
export const isEdgeWarm = async (
  sourceId: string,
  expiry: string
): Promise<boolean> => {
  try {
    return (await redis.get(buildEdgeWarmKey(sourceId, expiry))) !== null
  } catch (error) {
    logger.warn({ err: error }, 'Edge warm read degraded (fail-safe)')
    return false
  }
}

/**
 * Marks a source and expiry warm (`SET … EX`).
 *
 * @param sourceId - Source ref
 * @param expiry - Unix-seconds expiry of the `full` URL
 * @param ttlSeconds - Lifetime of the flag
 */
export const markEdgeWarm = async (
  sourceId: string,
  expiry: string,
  ttlSeconds: number
): Promise<void> => {
  try {
    await redis.set(buildEdgeWarmKey(sourceId, expiry), '1', 'EX', ttlSeconds)
  } catch (error) {
    logger.warn({ err: error }, 'Edge warm mark degraded (fail-safe)')
  }
}

/**
 * Claims the right to warm a source and expiry (`SET … EX NX`).
 *
 * @returns `true` when claimed, `false` when another warm holds the lock or
 * the store is down
 */
export const claimEdgeWarmLock = async (
  sourceId: string,
  expiry: string
): Promise<boolean> => {
  try {
    const result = await redis.set(
      buildEdgeWarmLockKey(sourceId, expiry),
      '1',
      'EX',
      EDGE_WARM_LOCK_TTL_SECONDS,
      'NX'
    )
    return result === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Edge warm lock degraded (fail-safe)')
    return false
  }
}
