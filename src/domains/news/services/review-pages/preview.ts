/**
 * The stored draft as the public article page would draw it.
 *
 * @module domains/news/services/review-pages/preview
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { newsBodySchema } from '@news/schemas'
import { newsSubjectService } from '@news/services/news-subjects'
import type { NewsArticle } from '@news/types'
import { selectedLink } from '@news/utils/news-links'

const iso = (value: string | null) =>
  new Date(value ?? Date.now()).toISOString()

export const loadPreview = async (id: number) => {
  const row = await newsReviewRepository.readArticle(id)
  if (!row) return null
  const [links, signals] = await Promise.all([
    newsReviewRepository.readLinks(row.storyId),
    newsReviewRepository.readSignals(row.storyId),
  ])
  const body = newsBodySchema.parse(row.body)
  const chosen = selectedLink(links)
  const main = chosen && { ...chosen, isMain: true }
  const article: NewsArticle = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    standfirst: row.standfirst,
    language: row.language,
    type: row.type,
    publishedAt: iso(row.publishedAt),
    updatedAt: iso(row.updatedAt),
    readMinutes: Math.max(1, Math.ceil(JSON.stringify(body).length / 1100)),
    composedBy: row.composedBy,
    body,
    entities: main ? [main] : [],
    sources: signals.map((s) => ({ name: s.sourceName, url: s.url })),
  }
  const [subject, artwork] = await Promise.all([
    newsSubjectService.getCard(main),
    newsSubjectService.artwork(main, body),
  ])
  return { article, subject, artwork }
}
