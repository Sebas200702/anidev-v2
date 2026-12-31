/**
 * The row values of what an editor sent over the stored article.
 *
 * @module domains/news/services/review/draft
 */
import type { ReviewArticle } from '@news/repositories/news-review'
import { newsBodySchema } from '@news/schemas'
import {
  buildBody,
  type NewsContent,
  remapFlags,
  textChanged,
} from '@news/utils/editor-body'
import { markEdited } from '@news/utils/edited'

const isFilled = (code: string, { entry, opening }: NewsContent) =>
  (code === 'no-entry' && entry !== null) ||
  (code === 'no-artwork' && opening !== null && entry !== null)

/** Changed text is a person's; the model name stays for the queue. */
export const draftOf = (article: ReviewArticle, content: NewsContent) => {
  const stored = newsBodySchema.parse(article.body)
  const next = {
    title: content.title,
    standfirst: content.standfirst,
    body: buildBody(content, stored),
  }
  const changed = textChanged({ ...article, body: stored }, next)
  const marked = markEdited({ ...article, body: stored }, next, {
    checkFlags: remapFlags(article.checkFlags, content, next.body),
    // A gap now filled takes its doubt with it.
    doubts: article.doubts.filter((doubt) => !isFilled(doubt.code, content)),
  })
  return {
    ...next,
    ...marked,
    composedBy: changed ? ('person' as const) : article.composedBy,
  }
}
