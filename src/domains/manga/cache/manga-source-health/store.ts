/**
 * Recent per-provider failures of a manga chapter, over Dragonfly.
 *
 * @module domains/manga/cache/manga-source-health/store
 * @remarks
 * Feeds the page resolver only to REORDER providers (failing ones last); it
 * never removes a provider. Fail-open: a Dragonfly outage reads as "no
 * failures" and writes become no-ops.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

/** Seconds a failure keeps a provider at the back of the line. */
export const MANGA_SOURCE_FAILURE_TTL_SECONDS = 1800

const buildKey = (chapterId: number, provider: string): string =>
  `manga-src-fail:${chapterId}:${provider}`

/** Records one failed page resolve (`INCR` + first-hit `EXPIRE`). */
export const recordMangaSourceFailure = async (
  chapterId: number,
  provider: string
): Promise<void> => {
  try {
    const key = buildKey(chapterId, provider)
    await redis.incr(key)
    await redis.expire(key, MANGA_SOURCE_FAILURE_TTL_SECONDS, 'NX')
  } catch (error) {
    logger.warn({ err: error }, 'Manga source failure mark degraded')
  }
}

/** @returns Providers with a recent failure for the chapter; empty on error */
export const getFailedMangaProviders = async (
  chapterId: number,
  providers: string[]
): Promise<Set<string>> => {
  if (providers.length === 0) return new Set()
  try {
    const values = await redis.mget(
      providers.map((provider) => buildKey(chapterId, provider))
    )
    return new Set(providers.filter((_, index) => values[index] !== null))
  } catch (error) {
    logger.warn({ err: error }, 'Manga source health read degraded')
    return new Set()
  }
}
