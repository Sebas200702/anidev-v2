/**
 * What a model read on the pages of a story, so no page is read twice and a
 * failure is not repeated every round. Outlives the worker.
 *
 * @module domains/news/cache/page-reading/cache
 */
import { createHash } from 'node:crypto'
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import type { PageReading } from './types'

/** Raise it with the reader's prompt: every page may be read again, once. */
const READER_VERSION = 'r1'
const TTL_S = 30 * 86_400

/** By code unit, never by locale: the order is part of the key. */
const byCodeUnit = (a: string, b: string) => (a < b ? -1 : Number(a > b))

const keyFor = (urls: string[]) => {
  const sorted = urls.toSorted(byCodeUnit).join('\n')
  const hash = createHash('sha256').update(sorted)
  return `news:reading:${READER_VERSION}:${hash.digest('hex')}`
}

export const pageReading = {
  async get(urls: string[]): Promise<PageReading | null> {
    try {
      const stored = await redis.get(keyFor(urls))
      return stored ? (JSON.parse(stored) as PageReading) : null
    } catch (error) {
      logger.warn({ err: error }, 'News page reading unavailable')
      return null
    }
  },

  async set(urls: string[], reading: PageReading): Promise<void> {
    try {
      await redis.set(keyFor(urls), JSON.stringify(reading), 'EX', TTL_S)
    } catch (error) {
      logger.warn({ err: error }, 'News page reading not stored')
    }
  },
}
