/**
 * @module domains/news/services/review/after-change
 */
import { env } from '@config/env'
import { type PurgeResult, purgeUrls } from '@lib/cloudflare/purge'
import { clearNewsArticle } from '@news/cache/news'
import { newsPurgeUrls } from '@news/utils/news-purge-urls'

/** After a public article changes. Dragonfly first, so the edge refills. */
export const afterPublicChange = async (article: {
  id: number
  slug: string
}): Promise<PurgeResult> => {
  await clearNewsArticle(article.id)
  return purgeUrls(newsPurgeUrls(env.APP_BASE_URL, article))
}
