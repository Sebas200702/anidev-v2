/**
 * The alerts of a stored version, as the screen shows them and as a publish
 * computes them again.
 *
 * @module domains/news/services/review-alerts/stored
 */
import type {
  ReviewArticle,
  ReviewSignal,
} from '@news/repositories/news-review'
import { newsBodySchema, newsDoubtsSchema } from '@news/schemas'
import { editableBlocks, factRows } from '@news/utils/review-view'
import { reviewAlerts } from './util'

interface Stored {
  article: ReviewArticle
  signals: ReviewSignal[]
  /** Whether a catalog entry is chosen, and whether there is any to pick. */
  isChosen: boolean
  hasEntries: boolean
}

export const storedAlerts = ({
  article,
  signals,
  isChosen,
  hasEntries,
}: Stored) => {
  // Linked since it was written: the entry is no longer missing.
  const doubts = newsDoubtsSchema
    .parse(article.doubts)
    .filter((doubt) => !isChosen || doubt.code !== 'no-entry')
  const facts = factRows(signals)
  const body = newsBodySchema.parse(article.body)
  const alerts = reviewAlerts({
    doubts,
    facts,
    fields: [
      { key: 'title', text: article.title },
      { key: 'standfirst', text: article.standfirst },
      ...editableBlocks(body).map(({ from, text }) => ({
        key: String(from),
        text,
      })),
    ],
    flags: article.checkFlags,
    warnings: article.checkFlags.length,
    hasEntries,
    type: article.type,
  })
  return { doubts, facts, alerts }
}
