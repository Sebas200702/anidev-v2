/**
 * One writer per story, across processes, so a story costs one AI call.
 *
 * @module domains/news/cache/compose-lock/cache
 * @remarks The database still allows one article per story and language, so
 * losing this lock costs a request, never a second draft.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

/**
 * Above the worst case of one story, every model hung to its limit: the pages
 * 70 s, then the ten requests of an article, a minute each, and as many again
 * where a step does not count them.
 */
const TTL_MS = 1_800_000

/** Longer than a story stays pending for the same facts. */
const ASKED_TTL_S = 30 * 86_400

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

  /**
   * Whether no automatic run asked a model for this story yet, with these facts
   * and this way of writing. Asking is what it notes: a run that breaks after
   * the answer does not pay for another one.
   *
   * @param facts - The fingerprint of the facts, writing version included
   */
  async isFirstAsk(storyId: number, facts: string): Promise<boolean> {
    try {
      const key = `news:asked:${storyId}:${facts}`
      return (await redis.set(key, '1', 'EX', ASKED_TTL_S, 'NX')) === 'OK'
    } catch (error) {
      logger.warn({ err: error, storyId }, 'News compose memory unavailable')
      return true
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
