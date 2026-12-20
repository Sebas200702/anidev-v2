/**
 * Per-source throttle for sub-request failure records.
 *
 * @module domains/streaming/cache/source-health/throttle
 * @remarks
 * Source health is global, so one dead CDN failing dozens of segments (or one
 * viewer retrying) must not demote a source repeatedly. The claim is a single
 * atomic `SET NX EX` shared by every instance.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import { buildFailureRecordSlotKey } from './keys'

/**
 * Claims the right to record one failure of `sourceId` in this window.
 *
 * @param sourceId - Source ref
 * @param windowSeconds - Length of the window
 * @returns `true` for the first claim in the window; `false` for a repeat or
 * when the store is down (fail-open means no extra write, never a throw)
 */
export const claimFailureRecordSlot = async (
  sourceId: string,
  windowSeconds: number
): Promise<boolean> => {
  try {
    const result = await redis.set(
      buildFailureRecordSlotKey(sourceId),
      '1',
      'EX',
      windowSeconds,
      'NX'
    )
    return result === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Failure record throttle degraded (fail-open)')
    return false
  }
}
