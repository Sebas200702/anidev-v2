/**
 * How often a held draft was judged again, by article and facts.
 *
 * @module domains/news/cache/recheck/cache
 * @remarks Without Dragonfly nothing is due, so no model is asked in a loop.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'

const HOUR_MS = 3_600_000
/** The first after the draft, the others after the attempt before. */
const WAITS_MS = [HOUR_MS, 6 * HOUR_MS, 6 * HOUR_MS]
/** A draft still unread after these days gets its three attempts again. */
const TTL_S = 4 * 86_400

export interface Attempts {
  count: number
  /** Of the last attempt, or of the draft before any, in ms. */
  at: number
  /** Not before this time, after a reader out of quota, in ms. */
  notBefore?: number
}

const keyFor = (articleId: number, facts: string) =>
  `news:recheck:${articleId}:${facts}`

const write = async (
  articleId: number,
  facts: string,
  attempts: Attempts
): Promise<boolean> => {
  try {
    const value = JSON.stringify(attempts)
    await redis.set(keyFor(articleId, facts), value, 'EX', TTL_S)
    return true
  } catch (error) {
    logger.warn({ err: error, articleId }, 'News recheck not noted')
    return false
  }
}

export const recheckAttempts = {
  /** @returns The attempts so far when one more is due, else `null`. */
  async due(
    articleId: number,
    facts: string,
    createdMs: number
  ): Promise<Attempts | null> {
    try {
      const stored = await redis.get(keyFor(articleId, facts))
      const known = stored
        ? (JSON.parse(stored) as Attempts)
        : { count: 0, at: createdMs }
      const wait = WAITS_MS[known.count]
      const from = Math.max(known.at + (wait ?? 0), known.notBefore ?? 0)
      return wait && Date.now() >= from ? known : null
    } catch (error) {
      logger.warn({ err: error, articleId }, 'News recheck memory unavailable')
      return null
    }
  },

  /** Before the model is asked. @returns `false` when it could not be noted */
  note: (articleId: number, facts: string, { count }: Attempts) =>
    write(articleId, facts, { count: count + 1, at: Date.now() }),

  /** For a reader without an answer: no attempt, and none for a while. */
  postpone: (
    articleId: number,
    facts: string,
    before: Attempts,
    hours: number
  ) =>
    write(articleId, facts, {
      ...before,
      notBefore: Date.now() + hours * HOUR_MS,
    }),

  /** For a round the daily limit stopped: it was no attempt. */
  restore: (articleId: number, facts: string, before: Attempts) =>
    write(articleId, facts, before),
}
