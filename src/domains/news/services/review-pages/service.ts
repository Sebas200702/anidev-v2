/**
 * What the review pages render. Each read checks the editor first; `null` is
 * the page's 404.
 *
 * @module domains/news/services/review-pages/service
 */
import { editorIdOf } from '@news/policies/editor'
import { newsReviewRepository } from '@news/repositories/news-review'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { loadCard } from './card'
import { loadEditView } from './edit'

const LISTED = 30
const RECENT = 10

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
  /** Drafts newest first, and what was published lately. */
  async queue(locals: Locals) {
    if (!editorIdOf(locals)) return null
    const [ids, published] = await Promise.all([
      newsReviewRepository.listDraftIds(LISTED),
      newsReviewRepository.listPublished(RECENT),
    ])
    const cards = await Promise.all(ids.map(loadCard))
    return { drafts: cards.flatMap((card) => card ?? []), published }
  },

  article: (locals: Locals, rawId: string | undefined) =>
    ofArticle(locals, rawId, loadEditView),
}
