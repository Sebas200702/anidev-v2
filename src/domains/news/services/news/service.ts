/**
 * Read side of the news section: published articles only.
 *
 * @module domains/news/services/news/service
 */
import { stableStringify } from '@lib/cache/stable-stringify'
import { newsArticleCache, newsListCache } from '@news/cache/news'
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

const list = (query: NewsListQuery = {}): Promise<NewsList> => {
  const filters = newsListFiltersSchema.parse(query)
  return newsListCache.wrap(stableStringify(filters), async () => {
    const [rows, total] = await Promise.all([
      newsArticleRepository.findPublished(filters),
      newsArticleRepository.countPublished(filters),
    ])
    return { items: rows.map(toNewsCard), total }
  })
}

export const newsService = {
  list,

  /** @returns `null` when missing, draft or discarded (never cached) */
  getArticle: (id: number): Promise<NewsArticle | null> =>
    newsArticleCache
      .with({ shouldCache: (article) => article !== null })
      .wrap(id, async () => {
        const row = await newsArticleRepository.findPublishedById(id)
        return row ? toNewsArticle(row) : null
      }),

  /** Latest articles linked to one catalog entry. */
  async listForEntity(
    entityType: NewsEntityType,
    entityId: number,
    limit = 4
  ): Promise<NewsCard[]> {
    return (await list({ entityType, entityId, limit })).items
  },
}
