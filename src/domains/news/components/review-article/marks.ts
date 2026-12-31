/**
 * @module domains/news/components/review-article/marks
 */
import type { SelectedArticle } from '@news/services/review-pages'
import { editableBlocks } from '@news/utils/review-view'

/** The sentences to underline per field: only one that blocks, once. */
export const reviewMarks = ({ article, alerts }: SelectedArticle) => {
  const fields = [
    'title',
    'standfirst',
    ...editableBlocks(article.body).map((block) => String(block.from)),
  ]
  return new Map(
    fields.map((key) => {
      const own = (alerts.byField.get(key) ?? []).flatMap((alert) =>
        alert.isBlocking ? [alert.sentence!] : []
      )
      const all = new Set([...own, ...(alerts.marks.get(key) ?? [])])
      return [
        key,
        [...all].map((quote) => ({ code: 'flag' as const, quote })),
      ] as const
    })
  )
}
