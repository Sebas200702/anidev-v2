/**
 * Unit tests for the song details artist card and store links.
 *
 * @module domains/music/__tests__/mappers/song-details-artist
 */
import { mapSongDetails } from '@music/mappers/song-details'
import { describe, expect, it } from 'vitest'
import { songInput as input } from './song-details-fixture'

describe('mapSongDetails artist and stores', () => {
  it('builds the artist card with its songs linked to their pages', () => {
    expect(mapSongDetails(input).artistEntity).toEqual({
      kind: 'artist',
      title: 'milet',
      href: '/artist/4/milet',
      imageUrl: '/milet.jpg',
      meta: [
        { icon: 'music', label: '13 songs' },
        { icon: 'tv', label: '11 anime' },
      ],
      synopsis: 'Singer-songwriter.',
      thumbs: [{ title: 'Flare', href: '/music/20/flare', imageUrl: '/c20' }],
    })
  })

  it('names the stores and leaves an empty version count out', () => {
    const view = mapSongDetails({
      ...input,
      details: {
        ...input.details,
        versions: [],
        streams: [
          {
            provider: 'apple',
            url: 'https://a',
            externalId: null,
            country: null,
          },
          {
            provider: 'amazon',
            url: 'https://z',
            externalId: null,
            country: null,
          },
        ],
      },
    })
    expect(view.stat).toEqual({ label: 'Theme', value: 'ED 1' })
    expect(view.stores.map(({ label }) => label)).toEqual([
      'Apple Music',
      'Amazon Music',
    ])
  })
})
