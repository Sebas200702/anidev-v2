/**
 * Tests for the home feature (spotlight / banner) mapper.
 *
 * @module domains/anime/__tests__/mappers/anime-feature
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ type }: { type: string }) => `url:${type}`,
}))

vi.mock('@media/mappers/media-assets', () => ({
  detectMediaSource: () => 'fanart',
}))

import { mapAnimeFeature } from '@anime/mappers/anime-feature'
import type { AnimeDB } from '@anime/types'

const anime = {
  malId: 16498,
  title: 'Shingeki no Kyojin',
  titleEnglish: 'Attack on Titan',
  titleJapanese: '進撃の巨人',
  synopsis: 'Humanity behind walls.',
  score: 8.55,
  year: 2013,
  season: 'spring',
  type: 'TV',
  episodes: 25,
  members: 4_000_000,
} as AnimeDB

describe('mapAnimeFeature', () => {
  it('adds the clear art, english title and facts to the slide fields', () => {
    const feature = mapAnimeFeature({
      anime,
      media: [{ id: 1, mediaType: 'clearart', src: 'x', size: null }],
      genres: [],
    })

    expect(feature).toMatchObject({
      title: 'Shingeki no Kyojin',
      titleEnglish: 'Attack on Titan',
      titleJapanese: '進撃の巨人',
      altTitle: 'Attack on Titan',
      clearArt: 'url:clearart',
      bannerImage: '',
      type: 'TV',
      episodes: 25,
      members: 4_000_000,
      href: '/anime/16498/shingeki-no-kyojin',
    })
  })

  it('omits an english title equal to the main one', () => {
    const feature = mapAnimeFeature({
      anime: { ...anime, titleEnglish: 'Shingeki no Kyojin' },
      media: [],
      genres: [],
    })

    expect(feature.altTitle).toBeUndefined()
  })
})
