/**
 * What the public news pages render: stored articles plus the catalog entry
 * of each. Read only, the same for every visitor.
 *
 * @module domains/news/services/news-pages/service
 */
import { newsArticleRepository } from '@news/repositories/news-article'
import { newsService } from '@news/services/news'
import { newsSectionService } from '@news/services/news-sections'
import { newsSubjectService } from '@news/services/news-subjects'
import type { NewsArticle, NewsCard, NewsEntity } from '@news/types'
import { groupByDay } from '@news/utils/news-dates'
import type { NewsTabId } from '@news/utils/news-tabs'
import { logger } from '@utils/logger-util'
import type { NewsStory } from './types'

export const NEWS_PAGE_SIZE = 25
const LATEST = 3
const RELATED = 2

const withSubjects = (cards: NewsCard[]): Promise<NewsStory[]> =>
  Promise.all(
    cards.map(async (card) => ({
      card,
      subject: await newsSubjectService.get(card.mainEntity),
    }))
  )

/** Read only for a body that asks; without the sources, no lists. */
const readSections = async (
  main: NewsEntity | null,
  { id, type, body }: NewsArticle
) => {
  const isWorks = main?.type === 'staff' && type === 'obituary'
  if (!main || !(isWorks || body.some((b) => b.type === 'catalog'))) return {}
  try {
    const signals = await newsArticleRepository.findSignalFacts(id)
    return await newsSectionService.get(main, body, {
      signals,
      isObituary: type === 'obituary',
    })
  } catch (error) {
    logger.warn({ err: error }, 'News sections not read')
    return {}
  }
}

export const newsPageService = {
  async getLanding(tab: NewsTabId, page: number, size = NEWS_PAGE_SIZE - 1) {
    // The lead comes on top of the chosen size.
    const limit = size + 1
    const { items, total } = await newsService.list({
      page,
      limit,
      tab: tab === 'all' ? undefined : tab,
    })
    const stories = await withSubjects(items)
    const lead = page === 1 ? (stories.shift() ?? null) : null
    const days = groupByDay(
      stories.map((story) => ({
        ...story,
        publishedAt: story.card.publishedAt,
      }))
    )
    return {
      lead,
      days,
      total,
      pageCount: Math.ceil(total / limit),
    }
  },

  /** @returns `null` for anything that is not a published article */
  async getArticlePage(id: number) {
    const article = await newsService.getArticle(id)
    if (!article) return null
    const main = article.entities[0] ?? null
    const [sections, subject, artwork, same, latest] = await Promise.all([
      readSections(main, article),
      newsSubjectService.getCard(main),
      newsSubjectService.artwork(main, article.body),
      main ? newsService.listForEntity(main.type, main.id, RELATED + 1) : [],
      newsService.list({ limit: RELATED + 1 }),
    ])
    const related = new Map(
      [...same, ...latest.items]
        .filter((card) => card.id !== article.id)
        .map((card) => [card.id, card])
    )
    return {
      article,
      sections,
      subject,
      artwork,
      related: await withSubjects([...related.values()].slice(0, RELATED)),
    }
  },

  /** The home section is extra: a failure leaves it out. */
  async getLatest(): Promise<NewsStory[]> {
    try {
      const { items } = await newsService.list({ limit: LATEST })
      return await withSubjects(items)
    } catch (error) {
      logger.warn({ err: error }, 'Latest news not available')
      return []
    }
  },
}
