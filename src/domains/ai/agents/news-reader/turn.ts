/**
 * Whose turn it is: one number per job, shared by every process, so that
 * consecutive articles start on different providers.
 *
 * @module domains/ai/agents/news-reader/turn
 */
import { redis } from '@lib/cache/client'
import type { NewsRole } from './news-models'

/** @returns The next number, or 0 without Dragonfly; never throws */
export const nextTurn = async (role: NewsRole): Promise<number> => {
  try {
    return (await redis.incr(`ai:news-turn:${role}`)) || 0
  } catch {
    return 0
  }
}
