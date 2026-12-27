/**
 * What the review pages render. Each read checks the editor first; `null` is
 * the page's 404.
 *
 * @module domains/news/services/review-pages/service
 */
import { editorIdOf } from '@news/policies/editor'
import { newsReviewRepository } from '@news/repositories/news-review'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { loadEditView } from './edit'
import { loadPreview } from './preview'

const WAITING = 30
const LISTED = 30

type Locals = Pick<App.Locals, 'user'>

const ofArticle = async <T>(
  locals: Locals,
  rawId: string | undefined,
  load: (id: number) => Promise<T | null>
): Promise<T | null> => {
  if (!editorIdOf(locals) || !/^[1-9]\d*$/.test(rawId ?? '')) return null
  const id = int32IdSchema.safeParse(Number(rawId))
  return id.success ? load(id.data) : null
}

export const reviewPageService = {
  async queue(locals: Locals) {
    if (!editorIdOf(locals)) return null
    const [drafts, waiting, published, discarded] = await Promise.all([
      newsReviewRepository.listArticles('draft', LISTED),
      newsReviewRepository.listWaiting(WAITING),
      newsReviewRepository.listArticles('published', LISTED),
      newsReviewRepository.listArticles('discarded', LISTED),
    ])
    return { drafts, waiting, published, discarded }
  },

  article: (locals: Locals, rawId: string | undefined) =>
    ofArticle(locals, rawId, loadEditView),

  preview: (locals: Locals, rawId: string | undefined) =>
    ofArticle(locals, rawId, loadPreview),
}
