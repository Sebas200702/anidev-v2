/**
 * An editor's Publish of the stored article. The only path that sets
 * `approved_by`.
 *
 * @module domains/news/services/review/publish
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import type { NewsPublish } from '@news/utils/editor-body'
import { newsPublicChange } from '@news/services/public-change'
import { publishRefusal } from './checks'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

const CHANGED_SOURCES =
  'The sources or links of this story changed. Reload the page to see them ' +
  'before publishing.'

export const publishArticle = (
  id: number,
  { version, shown, confirmWarnings }: NewsPublish,
  editorId: string
): Promise<ReviewResult> =>
  onVersion(id, version, async (article) => {
    if (article.status !== 'draft') return refuse('status')
    const refused = await publishRefusal(article, article, confirmWarnings)
    if (refused) return refused
    const saved = await newsReviewRepository.write({
      id,
      version,
      publish: { approvedBy: editorId, shown },
    })
    if (saved === 'changed') {
      return refuse('stale', { message: CHANGED_SOURCES })
    }
    if (!saved) return refuse('stale')
    return { ok: true, purge: await newsPublicChange(saved) }
  })
