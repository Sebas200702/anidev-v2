/**
 * One article as the list shows it.
 *
 * @module domains/news/services/review-pages/rows
 */
import {
  newsReviewRepository,
  type PublishedArticle,
} from '@news/repositories/news-review'
import { newsBodySchema, newsDoubtsSchema } from '@news/schemas'
import { newsSubjectService } from '@news/services/news-subjects'
import { ownDrawing } from '@news/utils/news-drawing'
import { selectedLink } from '@news/utils/news-links'
import { shortReason, urgencyOf } from '@news/utils/review-doubts'
import { ageLabel, factRows } from '@news/utils/review-view'
import type { ReviewRow } from './types'

export const loadRow = async (
  id: number,
  published?: PublishedArticle
): Promise<ReviewRow | null> => {
  const article = await newsReviewRepository.readArticle(id)
  if (!article) return null
  const links = await newsReviewRepository.readLinks(article.storyId)
  const chosen = selectedLink(links)
  const main = chosen && { ...chosen, isMain: true }
  const body = newsBodySchema.parse(article.body)
  const [subject, artwork] = await Promise.all([
    newsSubjectService.get(main),
    newsSubjectService.artwork(main, body),
  ])
  const doubts = published
    ? []
    : newsDoubtsSchema
        .parse(article.doubts)
        .filter((doubt) => !chosen || doubt.code !== 'no-entry')
  const signals = published
    ? []
    : await newsReviewRepository.readSignals(article.storyId)
  // "Not enough facts" tells nothing: this private queue shows the headline.
  const source = doubts.some((doubt) => doubt.code === 'no-facts')
    ? signals[0]
    : undefined
  const told = {
    sources: new Set(signals.map(({ sourceName }) => sourceName)).size,
    hasEntries: links.length > 0,
    title: article.title,
    facts: factRows(signals),
  }
  const by = published?.approvedVia === 'system' ? 'Automatic' : 'By a person'
  return {
    id,
    title: source?.title ?? article.title,
    ...(source && { sourceName: source.sourceName }),
    // The poster first: a banner cropped to a square is a blur.
    thumb: subject?.coverUrl ?? artwork.hero,
    scene: ownDrawing(article.type)?.scene ?? 'expect',
    reason: published ? by : shortReason(doubts, article.type, told),
    urgency: published ? 0 : urgencyOf(doubts, article.type, told),
    age: ageLabel(published?.publishedAt ?? article.createdAt),
  }
}
