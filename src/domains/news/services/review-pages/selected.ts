/**
 * The selected article, shaped for the public article components, with what
 * the editor needs on top.
 *
 * @module domains/news/services/review-pages/selected
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { newsBodySchema, newsDoubtsSchema } from '@news/schemas'
import { newsArtworkService } from '@news/services/news-artwork'
import { selectedLink } from '@news/utils/news-links'
import { factRows, webUrl } from '@news/utils/review-view'
import type { NewsArticle } from '@news/types'
import { loadCandidates } from './candidates'

const WIDE = ['banner', 'background', 'screenshot']
const rank = (type: string) => {
  const at = WIDE.indexOf(type)
  return at === -1 ? WIDE.length : at
}

export const loadSelected = async (id: number) => {
  const row = await newsReviewRepository.readArticle(id)
  if (!row) return null
  const body = newsBodySchema.parse(row.body)
  // Read first: a change after it makes the publish stale, never unseen.
  const shown = await newsReviewRepository.readShown(row.storyId)
  const [links, signals] = await Promise.all([
    newsReviewRepository.readLinks(row.storyId),
    newsReviewRepository.readSignals(row.storyId),
  ])
  const chosen = selectedLink(links)
  const [candidates, options] = await Promise.all([
    loadCandidates(links),
    newsArtworkService.options(chosen),
  ])
  // The wide ones first: they are what opens an article well.
  const images = [...options].sort((a, b) => rank(a.type) - rank(b.type))
  const art = body.flatMap((block) => {
    if (block.type !== 'artwork') return []
    const image = images.find((option) => option.id === block.mediaId)
    return image ? [{ ...image, place: block.place }] : []
  })
  const sources = signals.flatMap(({ sourceName, title, url }) => {
    const web = webUrl(url)
    return web ? [{ name: sourceName, title, url: web }] : []
  })
  const published = row.publishedAt ?? row.createdAt
  const article: NewsArticle = {
    ...row,
    body,
    publishedAt: new Date(published).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
    readMinutes: Math.max(1, Math.ceil(JSON.stringify(body).length / 1100)),
    entities: chosen ? [{ ...chosen, isMain: true }] : [],
    sources: sources.map(({ name, url }) => ({ name, url })),
  }
  return {
    article,
    status: row.status,
    version: row.updatedAt,
    shown,
    warnings: row.checkFlags.length,
    doubts: newsDoubtsSchema.parse(row.doubts),
    facts: factRows(signals),
    images,
    opening: art.find((image) => image.place === 'opening') ?? null,
    inline: art.filter((image) => image.place === 'inline'),
    candidates,
    subject: candidates.find((entry) => entry.isSelected)?.card ?? null,
  }
}
