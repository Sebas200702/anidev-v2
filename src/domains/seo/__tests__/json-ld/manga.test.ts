import { describe, expect, it } from 'vitest'
import { buildMangaJsonLd } from '@seo/utils/json-ld'

const base = {
  baseUrl: 'https://anidev.app',
  url: '/manga/2/berserk',
  title: 'Berserk',
  genres: ['Action'],
  authors: [{ name: 'Miura, Kentarou', path: '/staff/1870/kentarou-miura' }],
}

describe('buildMangaJsonLd', () => {
  it('builds a ComicSeries with author, dates, image and rating', () => {
    expect(
      buildMangaJsonLd({
        ...base,
        alternateNames: ['ベルセルク'],
        description: 'Guts.',
        imagePath: '/media/manga/2/cover.webp',
        publishedFrom: '1989-08-25T00:00:00.000Z',
        publishedTo: null,
        score: 9.4,
        scoredBy: 300,
        publishers: ['Hakusensha'],
      })
    ).toEqual({
      '@type': 'ComicSeries',
      name: 'Berserk',
      alternateName: ['ベルセルク'],
      description: 'Guts.',
      image: 'https://anidev.app/media/manga/2/cover.webp',
      url: 'https://anidev.app/manga/2/berserk',
      startDate: '1989-08-25',
      genre: ['Action'],
      author: [
        {
          '@type': 'Person',
          name: 'Miura, Kentarou',
          url: 'https://anidev.app/staff/1870/kentarou-miura',
        },
      ],
      publisher: [{ '@type': 'Organization', name: 'Hakusensha' }],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: 9.4,
        bestRating: 10,
        ratingCount: 300,
      },
    })
  })

  it('omits the rating without a vote count and empty fields', () => {
    const node = buildMangaJsonLd({
      baseUrl: base.baseUrl,
      url: base.url,
      title: base.title,
      genres: [],
      authors: [],
      score: 9,
    })
    expect(Object.keys(node).sort()).toEqual(['@type', 'name', 'url'])
  })
})
