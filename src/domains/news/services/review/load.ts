/**
 * @module domains/news/services/review/load
 */
import {
  newsReviewRepository,
  type ReviewArticle,
} from '@news/repositories/news-review'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

/** Runs `next` only on the version the editor was looking at. */
export const onVersion = async (
  id: number,
  version: string,
  next: (article: ReviewArticle) => Promise<ReviewResult>
): Promise<ReviewResult> => {
  const article = await newsReviewRepository.readArticle(id)
  if (!article) return refuse('not-found')
  return article.updatedAt === version ? next(article) : refuse('stale')
}
