/**
 * Every news cache key carries a generation. A change replaces it after the
 * commit, so a read that began before writes under a key nobody reads again.
 *
 * @module domains/news/cache/news/generation
 */
import { randomUUID } from 'node:crypto'
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

const KEY = 'news:generation'

/** @returns `null` when the cache is down: read the database instead */
export const readNewsGeneration = async (): Promise<string | null> => {
  try {
    const current = await redis.get(KEY)
    if (current) return current
    // Random, so an evicted key never brings old entries back.
    await redis.set(KEY, randomUUID(), 'NX')
    return await redis.get(KEY)
  } catch (error) {
    logger.warn({ err: error }, 'News cache generation not read')
    return null
  }
}

export const renewNewsGeneration = () => redis.set(KEY, randomUUID())
