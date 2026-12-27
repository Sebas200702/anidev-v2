/**
 * Context is optional: a read that fails leaves it out.
 *
 * @module domains/news/services/story-context/or-none
 */
import { logger } from '@utils/logger-util'

export const orNone = async <T, F>(
  read: Promise<T>,
  fallback: F
): Promise<T | F> => {
  try {
    return await read
  } catch (error) {
    logger.warn({ err: error }, 'News catalog context not read')
    return fallback
  }
}
