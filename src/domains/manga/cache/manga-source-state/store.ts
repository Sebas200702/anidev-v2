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
  MANGA_OPEN_COOLDOWN_SECONDS,
  MANGA_PENDING_TTL_SECONDS,
  MANGA_REFRESH_COOLDOWN_SECONDS,
} from './constants'
import {
  buildMangaOpenCooldownKey,
  buildMangaPendingKey,
  buildMangaRefreshCooldownKey,
} from './keys'

/** Flags a manga as still hydrating chapters (`SET … EX`). */
export const markMangaPending = async (malId: number): Promise<void> => {
  try {
    await redis.set(
      buildMangaPendingKey(malId),
      '1',
      'EX',
      MANGA_PENDING_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending mark degraded (fail-open)')
  }
}

/** Clears the pending flag so polling stops once the resolve settled. */
export const clearMangaPending = async (malId: number): Promise<void> => {
  try {
    await redis.del(buildMangaPendingKey(malId))
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending clear degraded (fail-open)')
  }
}

/** @returns `true` while slower providers still resolve; `false` on any error */
export const isMangaPending = async (malId: number): Promise<boolean> => {
  try {
    return (await redis.get(buildMangaPendingKey(malId))) !== null
  } catch (error) {
    logger.warn({ err: error }, 'Manga pending read degraded (fail-open)')
    return false
  }
}

const claimCooldown = async (key: string, ttl: number): Promise<boolean> => {
  try {
    return (await redis.set(key, '1', 'EX', ttl, 'NX')) === 'OK'
  } catch (error) {
    logger.warn({ err: error }, 'Manga refresh cooldown degraded (fail-open)')
    return true
  }
}

/**
 * Claims the page-load refresh slot of a manga.
 *
 * @returns `true` for the one caller allowed to refresh; also on cache errors
 */
export const claimMangaRefreshCooldown = (malId: number): Promise<boolean> =>
  claimCooldown(
    buildMangaRefreshCooldownKey(malId),
    MANGA_REFRESH_COOLDOWN_SECONDS
  )

/** Claims the search slot of a chapter opened without a source. */
export const claimMangaOpenCooldown = (malId: number): Promise<boolean> =>
  claimCooldown(buildMangaOpenCooldownKey(malId), MANGA_OPEN_COOLDOWN_SECONDS)
