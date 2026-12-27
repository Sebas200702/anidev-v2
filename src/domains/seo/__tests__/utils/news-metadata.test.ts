import { describe, expect, it } from 'vitest'
import { newsArticleRowFixture } from '@news/fixtures'
import { buildNewsArticleJsonLd } from '@seo/utils/json-ld/news-article'
import {
  buildNewsArticleMeta,
  buildNewsListMeta,
} from '@seo/utils/news-metadata'

const base = 'https://anidev.app'

describe('news metadata', () => {
  it('uses the card of the linked entry and the canonical URL', () => {
    expect(buildNewsArticleMeta(newsArticleRowFixture, base)).toEqual({
      title: 'Frieren announces a third season - AniDev',
      description: 'The series returns.',
      url: `${base}/news/1/frieren-season-3-announced`,
      imageUrl: '/og/anime/52991.png',
    })
    expect(
      buildNewsArticleMeta({ ...newsArticleRowFixture, entities: [] }, base)
        .imageUrl
    ).toBeUndefined()
  })

  it('keeps an empty news list out of search engines', () => {
    expect(buildNewsListMeta('all', 1, 0, base).noIndex).toBe(true)
    expect(buildNewsListMeta('trailers', 2, 30, base)).toMatchObject({
      noIndex: false,
      url: `${base}/news?tab=trailers&page=2`,
    })
  })

  it('names AniDev as the author, no person', () => {
    const node = buildNewsArticleJsonLd(newsArticleRowFixture, base)
    expect(node).toMatchObject({
      '@type': 'NewsArticle',
      headline: 'Frieren announces a third season',
      datePublished: '2026-12-20T10:00:00.000Z',
      author: { '@type': 'Organization', name: 'AniDev' },
    })
    expect(JSON.stringify(node)).not.toContain('Person')
  })
})
