/**
 * Discard, restore and unpublish.
 *
 * @module domains/news/services/review/status
 */
import {
  type ArticleStatus,
  newsReviewRepository,
} from '@news/repositories/news-review'
import { newsPublicChange } from '@news/services/public-change'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

const move =
  (from: ArticleStatus, to: ArticleStatus) =>
  (id: number, version: string): Promise<ReviewResult> =>
    onVersion(id, version, async (article) => {
      if (article.status !== from) return refuse('status')
      const saved = await newsReviewRepository.transition(id, version, from, to)
      if (!saved) return refuse('stale')
      if (from !== 'published') return { ok: true }
      return { ok: true, purge: await newsPublicChange(saved) }
    })

export const statusChanges = {
  discard: move('draft', 'discarded'),
  restore: move('discarded', 'draft'),
  unpublish: move('published', 'draft'),
}
