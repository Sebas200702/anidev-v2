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
  (id: number, version: string, editorId?: string): Promise<ReviewResult> =>
    onVersion(id, version, async (article) => {
      if (article.status !== from) return refuse('status')
      const saved = await newsReviewRepository.transition(
        id,
        version,
        from,
        to,
        editorId
      )
      if (!saved) return refuse('stale')
      // The next action on it, an Undo, is based on this.
      const { version: next } = saved
      if (from !== 'published') return { ok: true, version: next }
      return { ok: true, version: next, purge: await newsPublicChange(saved) }
    })

export const statusChanges = {
  discard: move('draft', 'discarded'),
  restore: move('discarded', 'draft'),
  unpublish: move('published', 'draft'),
}
