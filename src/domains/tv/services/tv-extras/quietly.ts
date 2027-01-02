/**
 * Loads the blocks of a page that may be missing.
 *
 * @module domains/tv/services/tv-extras/quietly
 */
import type { TvRailData } from '@tv/utils/card-data'
import { logger } from '@utils/logger-util'

/** A block that fails is left out, not the page. */
export const quietly = async <T>(
  name: string,
  load: Promise<T>
): Promise<T | null> =>
  load.catch((error: unknown) => {
    logger.warn({ err: error, name }, 'tv: a block of a work did not load')
    return null
  })

export const withCards = (rails: TvRailData[]): TvRailData[] =>
  rails.filter(({ items }) => items.length > 0)
