/**
 * The edge-cached pages a published article appears on: itself, the landing
 * with each of its tabs, and home.
 *
 * @module domains/news/utils/news-purge-urls/util
 */
import { newsArticleHref, newsListHref } from '@news/utils/news-href'
import { NEWS_TABS } from '@news/utils/news-tabs'

export const newsPurgeUrls = (
  baseUrl: string,
  article: { id: number; slug: string }
): string[] => {
  const origin = baseUrl.replace(/\/+$/, '')
  return [
    newsArticleHref(article),
    ...NEWS_TABS.map((tab) => newsListHref(tab.id)),
    '/',
  ].map((path) => `${origin}${path}`)
}
