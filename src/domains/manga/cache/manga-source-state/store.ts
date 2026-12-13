/**
 * Shared manga chapter refresh state over Dragonfly.
 *
 * @module domains/manga/cache/manga-source-state/store
 * @remarks
 * Fail-open like the episode equivalent: a Dragonfly outage degrades to "not
 * pending" (reads), "refresh allowed" (cooldown) or a no-op (writes) and never
 * breaks reading.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  MANGA_PENDING_TTL_SECONDS,
  MANGA_REFRESH_COOLDOWN_SECONDS,
} from './constants'
import {
  MANGA_ALL_LANGUAGES,
  buildMangaPendingKey,
  buildMangaRefreshCooldownKey,
} from './keys'

/** Flags a manga as still hydrating chapters (`SET … EX`). */
export const markMangaPending = async (
  malId: number,
  language?: string
): Promise<void> => {
  try {
    await redis.set(
      buildMangaPendingKey(malId, language),
      '1',
      'EX',
      MANGA_PENDING_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending mark degraded (fail-open)')
  }
}

/** Clears the pending flag so polling stops once the resolve settled. */
export const clearMangaPending = async (
  malId: number,
  language?: string
): Promise<void> => {
  try {
    await redis.del(buildMangaPendingKey(malId, language))
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending clear degraded (fail-open)')
  }
}

/**
 * @param language - When given, a resolve hinted to it counts too (a full
 * resolve always does)
 * @returns `true` while slower providers still resolve; `false` on any error
 */
export const isMangaPending = async (
  malId: number,
  language?: string
): Promise<boolean> => {
  try {
    const keys = [buildMangaPendingKey(malId, MANGA_ALL_LANGUAGES)]
    if (language) keys.push(buildMangaPendingKey(malId, language))
    const values = await redis.mget(...keys)
    return values.some((value) => value !== null)
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending read degraded (fail-open)')
    return false
  }
}

/**
 * Claims the right to run the page-load background refresh of a manga.
 *
 * @param language - Cooldown scope; omitted means every language
 * @param seconds - Cooldown length
 * @returns `true` when claimed (or the store is down: fail-open), `false`
 * while a recent refresh holds the cooldown
 */
export const claimMangaRefreshCooldown = async (
  malId: number,
  language?: string,
  seconds: number = MANGA_REFRESH_COOLDOWN_SECONDS
): Promise<boolean> => {
  try {
    const result = await redis.set(
      buildMangaRefreshCooldownKey(malId, language),
      '1',
      'EX',
      seconds,
      'NX'
    )
    return result === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Manga refresh cooldown degraded (fail-open)')
    return true
  }
}
