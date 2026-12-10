/**
 * Tests for the music-list service grouping helpers.
 *
 * @module domains/music/__tests__/services/music-list-helpers
 * @remarks
 * Covers the page-wide grouping of store links (one per provider, Spotify
 * first) and of the first anime of each theme by music id.
 */
import { describe, expect, it } from 'vitest'
import {
  groupAnimeByMusicId,
  groupStreamsByMusicId,
} from '@music/services/music-list/helpers'
import type { MusicStreamDB } from '@music/types/music-db-types'

const stream = (over: Partial<MusicStreamDB>): MusicStreamDB => ({
  id: 1,
  musicId: 9721,
  provider: 'spotify',
  url: 'https://open.spotify.com/track/1',
  externalId: null,
  country: null,
  ...over,
})

describe('groupStreamsByMusicId', () => {
  it('keeps one link per provider in Spotify, Apple, Amazon order', () => {
    const grouped = groupStreamsByMusicId([
      stream({ provider: 'amazon', url: 'az' }),
      stream({ provider: 'apple', url: 'jp', country: 'jp' }),
      stream({ provider: 'apple', url: 'us', country: 'us' }),
      stream({ provider: 'spotify', url: 'sp' }),
      stream({ musicId: 1, provider: 'apple', url: 'other' }),
    ])

    expect(grouped).toEqual({
      9721: [
        { provider: 'spotify', url: 'sp' },
        { provider: 'apple', url: 'jp' },
        { provider: 'amazon', url: 'az' },
      ],
      1: [{ provider: 'apple', url: 'other' }],
    })
  })

  it('returns an empty record without streams', () => {
    expect(groupStreamsByMusicId([])).toEqual({})
  })
})

describe('groupAnimeByMusicId', () => {
  it('indexes the anime context of each theme by music id', () => {
    expect(
      groupAnimeByMusicId([
        { musicId: 12476, malId: 52991, title: 'Sousou no Frieren' },
      ])
    ).toEqual({ 12476: { malId: 52991, title: 'Sousou no Frieren' } })
  })
})
