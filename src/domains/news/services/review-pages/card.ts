/**
 * One draft as the queue shows it: its doubts, text, artwork, facts and links.
 *
 * @module domains/news/services/review-pages/card
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { newsBodySchema, newsDoubtsSchema } from '@news/schemas'
import { newsSubjectService } from '@news/services/news-subjects'
import { selectedLink } from '@news/utils/news-links'
import { editableBlocks, factRows, webUrl } from '@news/utils/review-view'

export const loadSources = async (storyId: number) => {
  const signals = await newsReviewRepository.readSignals(storyId)
  return {
    facts: factRows(signals),
    sources: signals.map(({ sourceName, title, url }) => ({
      name: sourceName,
      title,
      url: webUrl(url),
    })),
  }
}

export const loadCard = async (id: number) => {
  const article = await newsReviewRepository.readArticle(id)
  if (!article) return null
  const body = newsBodySchema.parse(article.body)
  // Read first: a change after it makes the publish stale, never unseen.
  const shown = await newsReviewRepository.readShown(article.storyId)
  const [links, sources] = await Promise.all([
    newsReviewRepository.readLinks(article.storyId),
    loadSources(article.storyId),
  ])
  const chosen = selectedLink(links)
  const main = chosen && { ...chosen, isMain: true }
  const [subject, artwork] = await Promise.all([
    newsSubjectService.get(main),
    newsSubjectService.artwork(main, body),
  ])
  return {
    article,
    shown,
    blocks: editableBlocks(body),
    doubts: newsDoubtsSchema.parse(article.doubts),
    entry: subject && { name: subject.name, href: subject.href },
    artwork,
    ...sources,
  }
}

export type CardView = NonNullable<Awaited<ReturnType<typeof loadCard>>>
