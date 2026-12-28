/**
 * The row values of what an editor sent over the stored article.
 *
 * @module domains/news/services/review/draft
 */
import type { ReviewArticle } from '@news/repositories/news-review'
import type { NewsBlock } from '@news/types'
import { newsBodySchema } from '@news/schemas'
import {
  buildBody,
  type NewsContent,
  remapFlags,
  textChanged,
} from '@news/utils/editor-body'

/** Whether the words still appear in what the reader would see. */
const holds = (
  next: { title: string; standfirst: string; body: NewsBlock[] },
  quote: string
) => {
  const words = next.body.flatMap((block) => {
    if (block.type === 'list') return block.items
    return 'text' in block ? [block.text] : []
  })
  const all = [next.title, next.standfirst, ...words].join('\n')
  return all.toLowerCase().includes(quote.toLowerCase())
}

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
  return {
    ...next,
    checkFlags: remapFlags(article.checkFlags, content, next.body),
    // A doubt about words that are gone, or a gap now filled, goes with them.
    doubts: article.doubts.filter(
      (doubt) =>
        !isFilled(doubt.code, content) &&
        (!doubt.quote || holds(next, doubt.quote))
    ),
    composedBy: changed ? ('person' as const) : article.composedBy,
  }
}
