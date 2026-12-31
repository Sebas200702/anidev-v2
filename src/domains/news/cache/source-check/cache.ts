/**
 * What a publish just found of its sources, so that the yes to it is judged
 * against the same answer and no page is read twice.
 *
 * @module domains/news/cache/source-check/cache
 */
import { redis } from '@lib/cache/client'
import type { PageCheck } from '@news/services/source-pages'
import { logger } from '@utils/logger-util'

/** Raise it when what is kept changes. */
const CHECK_VERSION = 'c1'
const TTL_S = 120

const keyFor = (articleId: number, version: string) =>
  `news:source-check:${CHECK_VERSION}:${articleId}:${version}`

export const sourceChecks = {
  async get(articleId: number, version: string): Promise<PageCheck | null> {
    try {
      const stored = await redis.get(keyFor(articleId, version))
      return stored ? (JSON.parse(stored) as PageCheck) : null
    } catch (error) {
      logger.warn({ err: error }, 'News source check unavailable')
      return null
    }
  },

  async set(articleId: number, version: string, check: PageCheck) {
    try {
      const value = JSON.stringify(check)
      await redis.set(keyFor(articleId, version), value, 'EX', TTL_S)
    } catch (error) {
      logger.warn({ err: error }, 'News source check not stored')
    }
  },
}
