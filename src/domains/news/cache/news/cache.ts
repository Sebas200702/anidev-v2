/**
 * Caches of the news reads. Payloads hold ids only, never catalog data.
 *
 * @module domains/news/cache/news/cache
 */
import { defineCache } from '@lib/cache/define-cache'
import { CacheTtl } from '@lib/cache/config'
import type { NewsArticle, NewsList } from '@news/types'

export const newsArticleCache = defineCache<NewsArticle | null>({
  prefix: 'news:article',
  version: 'newsArticle',
  ttl: CacheTtl.Medium,
})

/** Keyed by the stable form of the filters. */
export const newsListCache = defineCache<NewsList>({
  prefix: 'news:list',
  version: 'newsList',
  ttl: CacheTtl.Short,
})
