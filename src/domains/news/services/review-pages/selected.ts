/**
 * The selected article, shaped for the public article components, with what
 * the editor needs on top.
 *
 * @module domains/news/services/review-pages/selected
 */
import { newsReviewRepository } from '@news/repositories/news-review'
import { newsBodySchema, newsDoubtsSchema } from '@news/schemas'
import { newsArtworkService } from '@news/services/news-artwork'
import { newsSectionService } from '@news/services/news-sections'
import { selectedLink, suggestedLink } from '@news/utils/news-links'
import { editableBlocks, factRows, webUrl } from '@news/utils/review-view'
import type { NewsArticle } from '@news/types'
import { reviewAlerts } from './alerts'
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
  // A suggested entry shows too, so the editor sees what confirming it adds.
  const suggested = suggestedLink(links)
  const listed = chosen ?? suggested
  const [candidates, options, sections] = await Promise.all([
    loadCandidates(links),
    newsArtworkService.options(listed),
    newsSectionService.get(listed, body, {
      signals: signals.map((signal) => signal.facts),
      isObituary: row.type === 'obituary',
    }),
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
  // Linked since it was written: the entry is no longer missing.
  const doubts = newsDoubtsSchema
    .parse(row.doubts)
    .filter((doubt) => !chosen || doubt.code !== 'no-entry')
  const facts = factRows(signals)
  const alerts = reviewAlerts({
    doubts,
    facts,
    fields: [
      { key: 'title', text: row.title },
      { key: 'standfirst', text: row.standfirst },
      ...editableBlocks(body).map(({ from, text }) => ({
        key: String(from),
        text,
      })),
    ],
    flags: row.checkFlags,
    warnings: row.checkFlags.length,
    hasEntries: candidates.length > 0,
    type: row.type,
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
    doubts,
    alerts,
    facts,
    hasEntries: candidates.length > 0,
    images,
    sections,
    isSuggested: !!suggested,
    artEntry: listed ? `${listed.type}:${listed.id}` : '',
    opening: art.find((image) => image.place === 'opening') ?? null,
    inline: art.filter((image) => image.place === 'inline'),
    candidates,
    subject: candidates.find((entry) => entry.isSelected)?.card ?? null,
  }
}
