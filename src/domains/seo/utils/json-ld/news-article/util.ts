/**
 * schema.org `NewsArticle`. The author is AniDev: no person signs.
 *
 * @module domains/seo/utils/json-ld/news-article/util
 */
import type { NewsArticle } from '@news/types'
import { newsArticleHref } from '@news/utils/news-href'
import {
  absoluteUrl,
  type JsonLdNode,
  pruneJsonLd,
} from '@seo/utils/json-ld/shared'
import { newsOgImage } from '@seo/utils/news-metadata'

export const buildNewsArticleJsonLd = (
  article: NewsArticle,
  baseUrl: string
): JsonLdNode => {
  const url = absoluteUrl(baseUrl, newsArticleHref(article))
  const publisher = {
    '@type': 'Organization',
    name: 'AniDev',
    url: absoluteUrl(baseUrl, '/'),
  }
  return pruneJsonLd({
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.standfirst,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(baseUrl, newsOgImage(article)),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    inLanguage: article.language,
    author: publisher,
    publisher,
  })
}
