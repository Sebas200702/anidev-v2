/**
 * "Check changes": two readers on the text a person changed. It takes no lock
 * and writes marks only.
 *
 * @module domains/news/services/review/check
 */
import { checkStoredText } from '@news/services/composer'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

export const checkArticle = (
  id: number,
  version: string,
  editorId?: string
): Promise<ReviewResult> =>
  onVersion(id, version, async (article) => {
    if (article.status === 'discarded') return refuse('status')
    const outcome = await checkStoredText(article, editorId)
    if (outcome === 'changed') return refuse('stale')
    const isUnanswered = outcome === 'no-answer' || outcome === 'out-of-quota'
    return { ok: true, ...(isUnanswered && { unanswered: true as const }) }
  })
