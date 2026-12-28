/**
 * The server rules of a save and of a publish.
 *
 * @module domains/news/services/review/checks
 */
import {
  newsReviewRepository,
  type ReviewArticle,
} from '@news/repositories/news-review'
import { newsArtworkService } from '@news/services/news-artwork'
import { newsBodySchema } from '@news/schemas'
import type { NewsCheckFlag } from '@news/types'
import type { NewsContent } from '@news/utils/editor-body'
import { suggestedLink } from '@news/utils/news-links'
import { publishBlocker } from '@news/utils/publish-rules'
import { refuse } from './refuse'
import type { ReviewResult } from './types'

/**
 * Every chosen image is a different one of the chosen entry, or, with none
 * chosen, of the entry that waits to be confirmed.
 */
export const ownsArtwork = async (
  { entry, opening, inline }: NewsContent,
  storyId: number
): Promise<boolean> => {
  const chosen = opening ? [opening, ...inline] : inline
  if (chosen.length === 0) return true
  const images = await newsArtworkService.options(
    entry ?? suggestedLink(await newsReviewRepository.readLinks(storyId))
  )
  const owned = new Set(images.map((image) => image.id))
  return (
    new Set(chosen).size === chosen.length &&
    chosen.every((image) => owned.has(image))
  )
}

/** @returns `null` when the text may be published. */
export const publishRefusal = async (
  article: ReviewArticle,
  next: { title: string; body: unknown; checkFlags: NewsCheckFlag[] },
  isConfirmed = false
): Promise<ReviewResult | null> => {
  const isAdult = await newsReviewRepository.hasAdultLink(article.storyId)
  const { language } = article
  const body = newsBodySchema.parse(next.body)
  const blocker = publishBlocker({ ...next, body, language, isAdult })
  if (blocker) return refuse(blocker)
  const warnings = next.checkFlags.length
  if (warnings > 0 && !isConfirmed) {
    return refuse('confirm-warnings', { warnings })
  }
  return null
}
