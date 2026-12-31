/**
 * An editor's Publish of the stored article. The only path that sets
 * `approved_by`.
 *
 * @module domains/news/services/review/publish
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import type { NewsPublish } from '@news/utils/editor-body'
import { newsPublicChange } from '@news/services/public-change'
import { openAlerts } from './alerts'
import { publishRefusal } from './checks'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

const CHANGED_SOURCES =
  'The sources or links of this story changed, or what was checked of it. ' +
  'Reload the page to see them before publishing.'

export const publishArticle = (
  id: number,
  { version, shown, confirmWarnings, acknowledged }: NewsPublish,
  editorId: string
): Promise<ReviewResult> =>
  onVersion(id, version, async (article) => {
    if (article.status !== 'draft') return refuse('status')
    // What no yes can pass.
    const barred = await publishRefusal(article, article, true)
    if (barred) return barred
    const { lines, digest, sources } = await openAlerts(article)
    if (lines.length > 0 && acknowledged !== digest) {
      return refuse('confirm-alerts', { alerts: lines, digest })
    }
    // A yes to the alerts is a yes to the warnings among them.
    const warnings = article.checkFlags.length
    if (!lines.length && warnings > 0 && !confirmWarnings) {
      return refuse('confirm-warnings', { warnings })
    }
    const saved = await newsReviewRepository.write({
      id,
      version,
      publish: {
        approvedBy: editorId,
        shown,
        marked: article.marked,
        details: { acknowledged: lines, sources },
      },
    })
    if (saved === 'changed') {
      return refuse('stale', { message: CHANGED_SOURCES })
    }
    if (!saved) return refuse('stale')
    return { ok: true, purge: await newsPublicChange(saved) }
  })
