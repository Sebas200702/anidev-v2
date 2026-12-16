/**
 * Shared source refresh state over Dragonfly.
 *
 * @module domains/streaming/cache/source-refresh-state/store
 * @remarks
 * Fail-open: a Dragonfly outage is logged and degrades to "not pending"
 * (reads), "refresh allowed" (cooldown) or a no-op (writes); it never breaks
 * playback.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  PLAYBACK_PENDING_TTL_SECONDS,
  SOURCE_REFRESH_COOLDOWN_SECONDS,
} from './constants'
import { buildPlaybackPendingKey, buildRefreshCooldownKey } from './keys'

/**
 * Flags an episode as still hydrating sources (`SET … EX`).
 *
 * @param episodeId - Surrogate `episode.id`
 */
export const markPlaybackPending = async (episodeId: number): Promise<void> => {
  try {
    await redis.set(
      buildPlaybackPendingKey(episodeId),
      '1',
      'EX',
      PLAYBACK_PENDING_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Playback pending mark degraded (fail-open)')
  }
}

/**
 * Clears the pending flag so polling stops once the resolve settled.
 * Fail-open: a Dragonfly error only means the flag expires on its own TTL.
 *
 * @param episodeId - Internal episode id.
 */
export const clearPlaybackPending = async (
  episodeId: number
): Promise<void> => {
  try {
    await redis.del(buildPlaybackPendingKey(episodeId))
  } catch (error) {
    logger.warn({ err: error }, 'Playback pending clear degraded (fail-open)')
  }
}

/**
 * @param episodeId - Surrogate `episode.id`
 * @returns `true` while slower providers still resolve; `false` on any error
 */
export const isPlaybackPending = async (
  episodeId: number
): Promise<boolean> => {
  try {
    return (await redis.get(buildPlaybackPendingKey(episodeId))) !== null
  } catch (error) {
    logger.warn({ err: error }, 'Playback pending read degraded (fail-open)')
    return false
  }
}

/**
 * Claims the right to run the page-load background refresh of an episode.
 *
 * @param episodeId - Surrogate `episode.id`
 * @returns `true` when claimed (or the store is down: fail-open), `false`
 * while a recent refresh holds the cooldown
 */
export const claimRefreshCooldown = async (
  episodeId: number
): Promise<boolean> => {
  try {
    const result = await redis.set(
      buildRefreshCooldownKey(episodeId),
      '1',
      'EX',
      SOURCE_REFRESH_COOLDOWN_SECONDS,
      'NX'
    )
    return result === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Refresh cooldown degraded (fail-open)')
    return true
  }
}
