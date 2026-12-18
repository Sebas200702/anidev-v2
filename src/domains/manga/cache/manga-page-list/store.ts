/**
 * Short-lived cache of the provider page list of one chapter.
 *
 * @module domains/manga/cache/manga-page-list/store
 * @remarks
 * Holds the upstream image URLs and the headers they need, never a signed
 * token: tokens are minted on every read. Server-side only. Fail-open: a
 * Dragonfly outage reads as a miss and writes become no-ops.
 */
import { redis } from '@lib/cache/client'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import { logger } from '@utils/logger-util'

/** Seconds a resolved page list is reused by the continue-reading cards. */
export const MANGA_PAGE_LIST_TTL_SECONDS = 600

/** Upstream pages of one chapter. */
export interface MangaPageList {
  urls: string[]
  headers: Record<string, string>
}

const key = (malId: number, chapterId: number): string =>
  `manga:pages:v${CACHE_VERSIONS.mangaPageList}:${malId}:${chapterId}`

export const getCachedMangaPageList = async (
  malId: number,
  chapterId: number
): Promise<MangaPageList | undefined> => {
  try {
    const raw = await redis.get(key(malId, chapterId))
    return raw ? (JSON.parse(raw) as MangaPageList) : undefined
  } catch (error) {
    logger.warn({ err: error }, 'Manga page list read degraded (fail-open)')
    return undefined
  }
}

export const setCachedMangaPageList = async (
  malId: number,
  chapterId: number,
  list: MangaPageList
): Promise<void> => {
  try {
    await redis.set(
      key(malId, chapterId),
      JSON.stringify(list),
      'EX',
      MANGA_PAGE_LIST_TTL_SECONDS
    )
  } catch (error) {
    logger.warn({ err: error }, 'Manga page list write degraded (fail-open)')
  }
}
