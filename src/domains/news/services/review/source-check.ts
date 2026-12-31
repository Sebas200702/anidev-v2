/**
 * Whether the pages the article was read on still say what they said.
 *
 * @module domains/news/services/review/source-check
 */
import { sourceChecks } from '@news/cache/source-check'
import { newsEventRepository } from '@news/repositories/news-event'
import type { ReviewSignal } from '@news/repositories/news-review'
import { checkPages, type PageCheck } from '@news/services/source-pages'
import { logger } from '@utils/logger-util'

/** @returns Nothing to tell for an article without a recorded reading */
export const checkSources = async (
  articleId: number,
  version: string,
  signals: ReviewSignal[]
): Promise<PageCheck> => {
  const kept = await sourceChecks.get(articleId, version)
  if (kept) return kept
  try {
    const recorded = await newsEventRepository.readPages(articleId)
    if (!recorded.length) return { changed: [], unchecked: [] }
    const check = await checkPages(
      recorded,
      signals.map((signal) => ({ ...signal, publishedAt: null, facts: {} }))
    )
    await sourceChecks.set(articleId, version, check)
    return check
  } catch (error) {
    // Publishing never waits on this.
    logger.warn({ reason: (error as Error).name }, 'News sources not checked')
    return { changed: [], unchecked: signals.map(({ url }) => url) }
  }
}
