import { describe, expect, it } from 'vitest'
import { buildAnimeJsonLd } from '@seo/utils/json-ld'

const base = {
  baseUrl: 'https://anidev.app',
  url: '/anime/1/cowboy-bebop',
  title: 'Cowboy Bebop',
  format: 'TV',
  genres: ['Action', 'Sci-Fi'],
  studios: [{ name: 'Sunrise', path: '/studio/14/sunrise' }],
}

describe('buildAnimeJsonLd', () => {
  it('builds a TVSeries with absolute url/image and every required field', () => {
    const node = buildAnimeJsonLd({
      ...base,
      alternateNames: ['Cowboy Bebop', 'カウボーイビバップ', 'Cowboy Bebop'],
      description: 'Bounty hunters in space.',
      imagePath: '/media/anime/1/poster.webp',
      airedFrom: '1998-04-03T00:00:00.000Z',
      episodes: 26,
      score: 8.75,
      scoredBy: 1000,
    })
    expect(node).toEqual({
      '@type': 'TVSeries',
      name: 'Cowboy Bebop',
      alternateName: ['カウボーイビバップ'],
      description: 'Bounty hunters in space.',
      image: 'https://anidev.app/media/anime/1/poster.webp',
      url: 'https://anidev.app/anime/1/cowboy-bebop',
      startDate: '1998-04-03',
      numberOfEpisodes: 26,
      genre: ['Action', 'Sci-Fi'],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: 8.75,
        bestRating: 10,
        ratingCount: 1000,
      },
      productionCompany: [
        {
          '@type': 'Organization',
          name: 'Sunrise',
          url: 'https://anidev.app/studio/14/sunrise',
        },
      ],
    })
  })

  it('uses Movie for the Movie format, with datePublished and no episode count', () => {
    const node = buildAnimeJsonLd({
      ...base,
      format: 'Movie',
      airedFrom: '2001-09-01T00:00:00.000Z',
      episodes: 1,
    })
    expect(node['@type']).toBe('Movie')
    expect(node.datePublished).toBe('2001-09-01')
    expect(node).not.toHaveProperty('startDate')
    expect(node).not.toHaveProperty('numberOfEpisodes')
  })

  it('omits the rating unless a score and a vote count both exist', () => {
    expect(
      buildAnimeJsonLd({ ...base, score: 8, scoredBy: 0 })
    ).not.toHaveProperty('aggregateRating')
    expect(
      buildAnimeJsonLd({ ...base, score: null, scoredBy: 50 })
    ).not.toHaveProperty('aggregateRating')
  })

  it('omits empty fields and never emits null', () => {
    const node = buildAnimeJsonLd({
      baseUrl: base.baseUrl,
      url: base.url,
      title: base.title,
      format: 'TV',
      genres: [],
      studios: [],
      description: '',
      airedFrom: null,
      episodes: null,
    })
    expect(Object.keys(node).sort()).toEqual(['@type', 'name', 'url'])
    expect(JSON.stringify(node)).not.toContain('null')
  })
})
