/**
 * Clears what a saved article changes.
 *
 * @module domains/news/cache/news/clear
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import { newsArticleCache, newsListCache } from './cache'

const unlinkMatching = async (pattern: string): Promise<void> => {
  let cursor = '0'
  do {
    const [next, keys] = await redis.scan(
      cursor,
      'MATCH',
      pattern,
      'COUNT',
      500
    )
    if (keys.length > 0) await redis.unlink(...keys)
    cursor = next
  } while (cursor !== '0')
}

/**
 * Drops one article and every news list, since a save can move any page of
 * them. Keys of all origins match. Dragonfly only, not the edge cache.
 */
export const clearNewsArticle = async (id: number): Promise<void> => {
  try {
    await unlinkMatching(`${newsArticleCache.key(id)}|*`)
    await unlinkMatching(newsListCache.key('*'))
  } catch (error) {
    logger.warn({ err: error, id }, 'News cache not cleared')
  }
}
