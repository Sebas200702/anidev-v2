/**
 * URLs of the news section.
 *
 * @module domains/news/utils/news-href/util
 */
import type { NewsTabId } from '@news/utils/news-tabs'

export const newsArticleHref = ({ id, slug }: { id: number; slug: string }) =>
  `/news/${id}/${slug}`

export const newsListHref = (tab: NewsTabId = 'all', page = 1): string => {
  const params = new URLSearchParams()
  if (tab !== 'all') params.set('tab', tab)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()
  return query ? `/news?${query}` : '/news'
}
