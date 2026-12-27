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

/** Changed text is a person's; the model name stays for the queue. */
export const draftOf = (article: ReviewArticle, content: NewsContent) => {
  const stored = newsBodySchema.parse(article.body)
  const next = {
    title: content.title,
    standfirst: content.standfirst,
    body: buildBody(content, stored),
  }
  const changed = textChanged({ ...article, body: stored }, next)
  return {
    ...next,
    checkFlags: remapFlags(article.checkFlags, content, next.body),
    composedBy: changed ? ('person' as const) : article.composedBy,
  }
}
