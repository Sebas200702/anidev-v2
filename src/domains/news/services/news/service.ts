/**
 * Read side of the news section: published articles only.
 *
 * @module domains/news/services/news/service
 */
import { stableStringify } from '@lib/cache/stable-stringify'
import {
  newsArticleCache,
  newsListCache,
  readNewsGeneration,
} from '@news/cache/news'
import { toNewsArticle, toNewsCard } from '@news/mappers/news-article'
import { newsArticleRepository } from '@news/repositories/news-article'
import { newsListFiltersSchema } from '@news/schemas'
import type {
  NewsArticle,
  NewsCard,
  NewsEntityType,
  NewsList,
  NewsListQuery,
} from '@news/types'

const list = async (query: NewsListQuery = {}): Promise<NewsList> => {
  const filters = newsListFiltersSchema.parse(query)
  const load = async () => {
    const [rows, total] = await Promise.all([
      newsArticleRepository.findPublished(filters),
      newsArticleRepository.countPublished(filters),
    ])
    return { items: rows.map(toNewsCard), total }
  }
  const generation = await readNewsGeneration()
  if (!generation) return load()
  const key = `${generation}:${stableStringify(filters)}`
  return newsListCache.wrap(key, load)
}

export const newsService = {
  list,

  /** @returns `null` when missing, draft or discarded (never cached) */
  async getArticle(id: number): Promise<NewsArticle | null> {
    const load = async () => {
      const row = await newsArticleRepository.findPublishedById(id)
      return row ? toNewsArticle(row) : null
    }
    const generation = await readNewsGeneration()
    if (!generation) return load()
    return newsArticleCache
      .with({ shouldCache: (article) => article !== null })
      .wrap(`${generation}:${id}`, load)
  },

  /** Latest articles linked to one catalog entry. */
  async listForEntity(
    entityType: NewsEntityType,
    entityId: number,
    limit = 4
  ): Promise<NewsCard[]> {
    return (await list({ entityType, entityId, limit })).items
  },
}
