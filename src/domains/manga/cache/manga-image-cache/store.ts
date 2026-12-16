/**
 * Dragonfly cache of proxied manga page images.
 *
 * @module domains/manga/cache/manga-image-cache/store
 * @remarks
 * Each image is stored once per upstream URL (`manga-img:<sha256(url)>`), so
 * every reader, retry and reload after the first costs the provider nothing —
 * which is what keeps CDNs such as MangaDex from answering `429` to a burst.
 * Value layout: `<content-type>\n<raw bytes>`. Fail-open like the rest of the
 * manga caches: an outage reads as a miss and a failed write is a no-op, so
 * reading never breaks.
 */
import { createHash } from 'node:crypto'
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  MANGA_IMAGE_CACHE_MAX_BYTES,
  MANGA_IMAGE_CACHE_PREFIX,
  MANGA_IMAGE_CACHE_TTL_SECONDS,
} from './constants'
import type { CachedMangaImage } from './types'

const buildKey = (url: string): string =>
  `${MANGA_IMAGE_CACHE_PREFIX}${createHash('sha256').update(url).digest('hex')}`

/** @returns The cached image, or `undefined` on a miss, corrupt entry or outage */
export const getCachedMangaImage = async (
  url: string
): Promise<CachedMangaImage | undefined> => {
  try {
    const stored = await redis.getBuffer(buildKey(url))
    if (!stored) return undefined
    const separator = stored.indexOf(0x0a)
    if (separator <= 0) return undefined
    return {
      contentType: stored.subarray(0, separator).toString('utf8'),
      body: stored.subarray(separator + 1),
    }
  } catch (error) {
    logger.warn({ err: error }, 'Manga image cache read degraded (fail-open)')
    return undefined
  }
}

/** Stores an image unless it is over {@link MANGA_IMAGE_CACHE_MAX_BYTES}. */
export const cacheMangaImage = async (
  url: string,
  contentType: string,
  body: Buffer,
  ttlSeconds = MANGA_IMAGE_CACHE_TTL_SECONDS
): Promise<void> => {
  if (body.length > MANGA_IMAGE_CACHE_MAX_BYTES) return
  try {
    await redis.set(
      buildKey(url),
      Buffer.concat([Buffer.from(`${contentType}\n`), body]),
      'EX',
      ttlSeconds
    )
  } catch (error) {
    logger.warn({ err: error }, 'Manga image cache write degraded (fail-open)')
  }
}
