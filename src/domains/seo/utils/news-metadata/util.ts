/**
 * `<head>` copy of the news pages.
 *
 * @module domains/seo/utils/news-metadata/util
 */
import { translator } from '@shared/i18n/translate'
import type { Locale } from '@shared/i18n/locales'
import type { NewsArticle, NewsEntityType } from '@news/types'
import { newsArticleHref, newsListHref } from '@news/utils/news-href'
import { newsTabLabel, type NewsTabId } from '@news/utils/news-tabs'
import type { OgSection } from '@seo/constants/og-image'
import { buildOgImageUrl } from '@seo/utils/og-image/build-url'

/** A producer is carded as a studio. */
const OG_BY_ENTITY: Record<NewsEntityType, OgSection> = {
  anime: 'anime',
  manga: 'manga',
  character: 'character',
  staff: 'staff',
  producer: 'studio',
  magazine: 'magazine',
  music: 'music',
}

const absolute = (baseUrl: string, path: string) => new URL(path, baseUrl).href

export const newsOgImage = ({ entities }: NewsArticle): string | undefined => {
  const main = entities[0]
  return main && buildOgImageUrl(OG_BY_ENTITY[main.type], main.id)
}

export const buildNewsArticleMeta = (
  article: NewsArticle,
  baseUrl: string
) => ({
  title: `${article.title} - AniDev`,
  description: article.standfirst,
  url: absolute(baseUrl, newsArticleHref(article)),
  imageUrl: newsOgImage(article),
})

export const buildNewsListMeta = (
  tab: NewsTabId,
  page: number,
  total: number,
  baseUrl: string,
  locale?: Locale
) => {
  const t = translator(locale)
  const heading =
    tab === 'all'
      ? t('Anime and manga news')
      : t('{section} news', { section: t(newsTabLabel(tab)) })
  const paged = page > 1 ? `, ${t('page {page}', { page })}` : ''
  return {
    title: `${heading}${paged} - AniDev`,
    description: t(
      'Anime, manga and music news: announcements, trailers, release dates, cast and staff, with links to the original sources.'
    ),
    url: absolute(baseUrl, newsListHref(tab, page)),
    noIndex: total === 0,
  }
}
