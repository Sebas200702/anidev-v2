/**
 * @module domains/news/cache/news/clear
 */
import { logger } from '@utils/logger-util'
import { renewNewsGeneration } from './generation'

/** Old entries expire by TTL. @returns `false` when nothing was cleared */
export const clearNewsArticle = async (id: number): Promise<boolean> => {
  try {
    await renewNewsGeneration()
    return true
  } catch (error) {
    logger.warn({ err: error, id }, 'News cache not cleared')
    return false
  }
}
