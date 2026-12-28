/**
 * An editor's Save: one write, on the version the editor was working on. It
 * never publishes.
 *
 * @module domains/news/services/review/save
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { newsPublicChange } from '@news/services/public-change'
import type { NewsContent } from '@news/utils/editor-body'
import { ownsArtwork, publishRefusal } from './checks'
import { draftOf } from './draft'
import { entryChoice } from './entry'
import { onVersion } from './load'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

export const saveArticle = (
  id: number,
  content: NewsContent,
  editorId?: string
): Promise<ReviewResult> =>
  onVersion(id, content.version, async (article) => {
    if (article.status === 'discarded') return refuse('status')
    const choice = await entryChoice(article.storyId, content.entry)
    if (!choice) return refuse('entry')
    if (!(await ownsArtwork(content, article.storyId))) return refuse('artwork')

    const values = draftOf(article, content)
    const isPublic = article.status === 'published'
    // A correction of a public article obeys the rules of a publish.
    const refused =
      isPublic &&
      (await publishRefusal(article, values, content.confirmWarnings))
    if (refused) return refused

    const saved = await newsReviewRepository.write({
      id,
      version: content.version,
      values,
      link: choice.link,
      editorId,
    })
    if (!saved || saved === 'changed') return refuse('stale')
    return isPublic
      ? { ok: true, purge: await newsPublicChange(saved) }
      : { ok: true }
  })
