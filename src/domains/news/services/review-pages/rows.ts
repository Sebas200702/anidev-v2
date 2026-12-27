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
import { shortReason } from '@news/utils/review-doubts'
import { ageLabel } from '@news/utils/review-view'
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
  const by = published?.approvedVia === 'system' ? 'Automatic' : 'By a person'
  return {
    id,
    title: article.title,
    // The poster first: a banner cropped to a square is a blur.
    thumb: subject?.coverUrl ?? artwork.hero,
    scene: ownDrawing(article.type)?.scene ?? 'expect',
    reason: published
      ? by
      : shortReason(newsDoubtsSchema.parse(article.doubts), article.type),
    age: ageLabel(published?.publishedAt ?? article.createdAt),
  }
}
