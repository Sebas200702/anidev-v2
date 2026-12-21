import { describe, expect, it } from 'vitest'
import { buildAnimePageJsonLd } from '@anime/utils/page-meta'
import type { AnimeFullDetails } from '@anime/types'

const anime = {
  malId: 1,
  title: 'Cowboy Bebop',
  slug: 'cowboy-bebop',
  synopsis: 'Bounty hunters.',
  imageUrl: '/media/anime/1/poster',
  genres: ['Action'],
}
const full = {
  type: 'TV',
  titles: [
    { title: 'Cowboy Bebop', type: 'main' },
    { title: 'カウボーイビバップ', type: 'japanese' },
  ],
  airedFrom: '1998-04-03T00:00:00.000Z',
  episodes: 26,
  score: 8.7,
  scoredBy: 100,
  producers: [
    { name: 'Sunrise', role: 'studio', malId: 14 },
    { name: 'Bandai', role: 'licensor', malId: 2 },
  ],
} as unknown as AnimeFullDetails

describe('buildAnimePageJsonLd', () => {
  it('emits the series and the overview breadcrumb', () => {
    const graph = buildAnimePageJsonLd({
      baseUrl: 'https://anidev.app',
      anime,
      full,
      tab: 'overview',
    })
    const [series, crumbs] = graph['@graph']
    expect(series).toMatchObject({
      '@type': 'TVSeries',
      url: 'https://anidev.app/anime/1/cowboy-bebop',
      image: 'https://anidev.app/media/anime/1/poster',
      alternateName: ['カウボーイビバップ'],
      productionCompany: [{ name: 'Sunrise' }],
    })
    expect(crumbs.itemListElement).toHaveLength(3)
  })

  it('adds the tab crumb on a tab, keeping the entity URL', () => {
    const graph = buildAnimePageJsonLd({
      baseUrl: 'https://anidev.app',
      anime,
      full,
      tab: 'characters',
    })
    const list = graph['@graph'][1].itemListElement as {
      name: string
      item: string
    }[]
    expect(list.at(-1)).toMatchObject({
      name: 'Characters & Voice Actors',
      item: 'https://anidev.app/anime/1/cowboy-bebop/characters',
    })
    expect(graph['@graph'][0].url).toBe(
      'https://anidev.app/anime/1/cowboy-bebop'
    )
  })
})
