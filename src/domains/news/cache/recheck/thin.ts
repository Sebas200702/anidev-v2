/**
 * Stories with too little to write from, so the queue looks past them until
 * their facts or links change.
 *
 * @module domains/news/cache/recheck/thin
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

const KEY = 'news:thin'
const TTL_S = 30 * 86_400

export interface ThinStory {
  id: number
  /** Fingerprint of its facts and links when it was skipped. */
  mark: string
}

export const thinStories = {
  async add(id: number, mark: string): Promise<void> {
    try {
      await redis.zadd(KEY, Date.now() + TTL_S * 1000, `${id} ${mark}`)
      await redis.expire(KEY, TTL_S)
    } catch (error) {
      logger.warn({ err: error, storyId: id }, 'News thin story not noted')
    }
  },

  /** Empty without Dragonfly: every story is looked at, as before. */
  async list(): Promise<ThinStory[]> {
    try {
      await redis.zremrangebyscore(KEY, '-inf', Date.now())
      const members = await redis.zrange(KEY, 0, -1)
      return members.map((member) => {
        const [id, mark] = member.split(' ')
        return { id: Number(id), mark }
      })
    } catch (error) {
      logger.warn({ err: error }, 'News thin stories unavailable')
      return []
    }
  },
}
