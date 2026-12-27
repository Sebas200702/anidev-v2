/**
 * @module domains/news/services/public-change/service
 */
import { env } from '@config/env'
import { type PurgeResult, purgeUrls } from '@lib/cloudflare/purge'
import { clearNewsArticle } from '@news/cache/news'
import { newsPurgeUrls } from '@news/utils/news-purge-urls'

/** After a public article changes. Dragonfly first, so the edge refills. */
export const newsPublicChange = async (article: {
  id: number
  slug: string
}): Promise<PurgeResult> => {
  const isCleared = await clearNewsArticle(article.id)
  const purge = await purgeUrls(newsPurgeUrls(env.APP_BASE_URL, article))
  return isCleared ? purge : 'failed'
}
