/**
 * Save and publish: one write, on the version the editor was working on.
 * Only `publish` sets `published`, `approved_at` and `approved_by`.
 *
 * @module domains/news/services/review/save
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import type { NewsContent } from '@news/utils/editor-body'
import { afterPublicChange } from './after-change'
import { ownsArtwork, publishRefusal } from './checks'
import { draftOf } from './draft'
import { onVersion } from './load'
import { refuse } from './refuse'
import { entryChoice } from './entry'
import type { ReviewResult } from './types'

/** Only a public page needs its caches cleared. */
const published = async (
  saved: { id: number; slug: string },
  isPublish: boolean,
  before: string
): Promise<ReviewResult> =>
  isPublish || before === 'published'
    ? { ok: true, purge: await afterPublicChange(saved) }
    : { ok: true }

/** `editorId` is set by Publish only. */
export const saveArticle = (
  id: number,
  content: NewsContent,
  editorId?: string
): Promise<ReviewResult> =>
  onVersion(id, content.version, async (article) => {
    if (article.status === 'discarded') return refuse('status')
    const choice = await entryChoice(article.storyId, content.entry)
    if (!choice) return refuse('entry')
    if (!(await ownsArtwork(content))) return refuse('artwork')

    const values = draftOf(article, content)
    const publish = editorId ? { approvedBy: editorId } : undefined
    const refused =
      publish &&
      (await publishRefusal(article, values, content.confirmWarnings))
    if (refused) return refused

    const saved = await newsReviewRepository.write({
      id,
      version: content.version,
      values,
      link: choice.link,
      publish,
    })
    if (!saved) return refuse('stale')
    return published(saved, publish !== undefined, article.status)
  })
