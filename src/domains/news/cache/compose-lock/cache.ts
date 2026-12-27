/**
 * One writer per story, across processes, so a story costs one AI call.
 *
 * @module domains/news/cache/compose-lock/cache
 * @remarks The database still allows one article per story and language, so
 * losing this lock costs a request, never a second draft.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

/** Above the writer's 45 s budget. */
const TTL_MS = 120_000

const RELEASE = `if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0`

const keyFor = (storyId: number) => `news:compose:${storyId}`

export const composeLock = {
  /** @returns The token, or `null` when another call holds the story. */
  async take(storyId: number): Promise<string | null> {
    const token = crypto.randomUUID()
    try {
      const set = await redis.set(keyFor(storyId), token, 'PX', TTL_MS, 'NX')
      return set === 'OK' ? token : null
    } catch (error) {
      logger.warn({ err: error, storyId }, 'News compose lock unavailable')
      return token
    }
  },

  async release(storyId: number, token: string): Promise<void> {
    try {
      await redis.eval(RELEASE, 1, keyFor(storyId), token)
    } catch (error) {
      logger.warn({ err: error, storyId }, 'News compose lock not released')
    }
  },
}
