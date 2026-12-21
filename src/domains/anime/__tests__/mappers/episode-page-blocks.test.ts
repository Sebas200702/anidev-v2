/**
 * Unit tests for the episode page blocks mapper.
 *
 * @module domains/anime/__tests__/mappers/episode-page-blocks
 */
import { animeDetailsFixture, animeFullFixture } from '@anime/fixtures'
import { mapEpisodePageBlocks } from '@anime/mappers/episode-page-blocks'
import type { AnimeEpisodeDetail } from '@anime/types'
import { describe, expect, it } from 'vitest'

const episode = {
  id: 7,
  number: 7,
  title: 'Like a Fairy Tale',
  duration: '24 min',
  aired: '2023-10-20',
  imageUrl: '/media/episode/7/thumbnail',
  altImageText: '',
  synopsis: 'Frieren unexpectedly runs into a sworn enemy.',
} as unknown as AnimeEpisodeDetail

describe('mapEpisodePageBlocks', () => {
  it('describes the episode in the item context', () => {
    const { context } = mapEpisodePageBlocks({
      episode,
      anime: animeDetailsFixture,
      full: animeFullFixture,
    })
    expect(context).toMatchObject({
      kind: 'episode',
      aspect: 'video',
      kicker: 'This episode · E07',
      title: 'Like a Fairy Tale',
      imageUrl: '/media/episode/7/thumbnail',
      description: 'Frieren unexpectedly runs into a sworn enemy.',
    })
    expect(context.meta).toEqual([
      { icon: 'calendar', label: '20 Oct 2023' },
      { icon: 'clock', label: '24 min' },
    ])
  })

  it('names an untitled episode by its number', () => {
    const { context } = mapEpisodePageBlocks({
      episode: { ...episode, title: '' },
      anime: animeDetailsFixture,
      full: null,
    })
    expect(context.title).toBe('Episode 7')
  })

  it('describes the anime from the full record in the entity card', () => {
    const { entity } = mapEpisodePageBlocks({
      episode,
      anime: animeDetailsFixture,
      full: animeFullFixture,
    })
    expect(entity).toMatchObject({
      kind: 'anime',
      title: 'Cowboy Bebop',
      titleEnglish: 'Cowboy Bebop',
      titleJapanese: 'カウボーイビバップ',
      href: '/anime/1/cowboy-bebop',
      genres: ['Action', 'Award Winning', 'Sci-Fi'],
    })
    expect(entity.meta).toEqual([
      { icon: 'star', label: '8.75', tone: 'accent' },
      { icon: 'rank', label: 'Rank #46' },
      { icon: 'tv', label: 'TV · 26 eps' },
      { icon: 'calendar', label: 'Spring 1998' },
      { icon: 'studio', label: 'Sunrise' },
    ])
  })

  it('falls back to the light record when the full one is missing', () => {
    const { entity } = mapEpisodePageBlocks({
      episode,
      anime: animeDetailsFixture,
      full: null,
    })
    expect(entity.meta).toEqual([])
    expect(entity.genres).toEqual(animeDetailsFixture.genres)
    expect(entity.synopsis).toBe(animeDetailsFixture.synopsis)
  })

  it('links the neighbour episodes and draws the watched progress', () => {
    const { context } = mapEpisodePageBlocks({
      episode,
      anime: animeDetailsFixture,
      full: null,
      progress: 0.534,
      neighbours: {
        previous: {
          number: 6,
          title: 'The Hero of the Village',
          imageUrl: '/e6',
        },
        next: { number: 8, title: '', imageUrl: '' },
      },
      hrefFor: (number) => `/anime/1/episode/${number}`,
    })
    expect(context.progress).toBe(0.534)
    expect(context.meta).toContainEqual({
      icon: 'progress',
      label: 'Watched 53%',
    })
    expect(context.nav).toEqual({
      previous: {
        label: 'E06',
        title: 'The Hero of the Village',
        href: '/anime/1/episode/6',
        imageUrl: '/e6',
      },
      next: {
        label: 'E08 · Next',
        title: 'Episode 8',
        href: '/anime/1/episode/8',
        imageUrl: undefined,
      },
    })
  })
})
