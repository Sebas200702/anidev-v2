/**
 * Tests for {@link mapMusicListToAnimeMusic}.
 *
 * @module domains/anime/__tests__/mappers/anime-music
 * @remarks
 * Covers OP/ED type mapping, theme order, title fallback, and site URL construction. `@/config`
 * is mocked so the env-validated config is not loaded. Follows the repo TDD/unit-test layout.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config', () => ({
  config: { baseUrl: 'https://anidev.test' },
}))

import { mapMusicListToAnimeMusic } from '@anime/mappers/anime-music'
import type { AnimeThemeDB } from '@music/types/music-db-types'

const music = (over: Partial<AnimeThemeDB>): AnimeThemeDB =>
  ({
    id: 1,
    title: 'Blue Bird',
    type: 'OP',
    sequence: 1,
    episodes: '1-12',
    ...over,
  }) as AnimeThemeDB

describe('mapMusicListToAnimeMusic', () => {
  it('maps OP to opening and ED to ending', () => {
    const result = mapMusicListToAnimeMusic([
      music({ type: 'OP' }),
      music({ id: 2, type: 'ED' }),
    ])
    expect(result[0].type).toBe('opening')
    expect(result[1].type).toBe('ending')
  })

  it('labels UNK themes unknown, never as openings', () => {
    expect(
      mapMusicListToAnimeMusic([music({ type: 'UNK' as never })])[0].type
    ).toBe('unknown')
  })

  it('uses the real theme number published by MAL (OP1 before OP2)', () => {
    const result = mapMusicListToAnimeMusic([
      music({ id: 1, sequence: 2 }),
      music({ id: 2, sequence: 1 }),
    ])
    expect(result.map((r) => r.order)).toEqual([2, 1])
  })

  it('falls back to the array position when the source has no theme number', () => {
    const result = mapMusicListToAnimeMusic([
      music({ sequence: null }),
      music({ id: 2, sequence: null }),
    ])
    expect(result.map((r) => r.order)).toEqual([1, 2])
  })

  it('exposes the episode range the theme covers', () => {
    expect(
      mapMusicListToAnimeMusic([music({ episodes: '1-30' })])[0].episodes
    ).toBe('1-30')
  })

  it('builds the canonical site url (lowercase catalog slug)', () => {
    const result = mapMusicListToAnimeMusic([
      music({ id: 7, title: 'Blue Bird' }),
    ])
    expect(result[0].url).toBe('https://anidev.test/music/7/blue-bird')
  })

  it('uses the bare id url when the title gives no slug', () => {
    const result = mapMusicListToAnimeMusic([
      music({ id: 8, title: null }),
      music({ id: 9, title: '   ' }),
    ])
    expect(result.map(({ url }) => url)).toEqual([
      'https://anidev.test/music/8',
      'https://anidev.test/music/9',
    ])
  })

  it('falls back to Unknown Title when title is missing', () => {
    const result = mapMusicListToAnimeMusic([music({ title: null })])
    expect(result[0].title).toBe('Unknown Title')
  })

  it('falls back to Unknown Title for an empty or blank title', () => {
    const result = mapMusicListToAnimeMusic([
      music({ title: '' }),
      music({ title: '   ' }),
    ])
    expect(result.map(({ title }) => title)).toEqual([
      'Unknown Title',
      'Unknown Title',
    ])
  })

  it('maps artists with a staff portrait when they have a MAL id', () => {
    const [theme] = mapMusicListToAnimeMusic([
      {
        ...music({}),
        artists: [
          { name: 'Yui', malId: 5287 },
          { name: 'SID', malId: null },
        ],
      },
    ])
    expect(theme.artists).toEqual([
      { name: 'Yui', imageUrl: '/media/staff/5287/poster/small?r=2' },
      { name: 'SID', imageUrl: null },
    ])
  })

  it('maps a theme without artist data to an empty artist list', () => {
    expect(mapMusicListToAnimeMusic([music({})])[0].artists).toEqual([])
  })

  it('passes the store links through and defaults them to empty', () => {
    const streams = [{ provider: 'spotify', url: 'https://open.spotify.com/x' }]
    expect(
      mapMusicListToAnimeMusic([{ ...music({}), streams }])[0].streams
    ).toEqual(streams)
    expect(mapMusicListToAnimeMusic([music({})])[0].streams).toEqual([])
  })

  it('points the cover at the media route, sized for a 2x 80px square', () => {
    expect(mapMusicListToAnimeMusic([music({ id: 3434 })])[0].coverUrl).toBe(
      '/media/music/3434/cover?w=160&r=2'
    )
  })

  it('points the audio preview at the media route', () => {
    expect(mapMusicListToAnimeMusic([music({ id: 3434 })])[0].audioUrl).toBe(
      '/media/music/3434/audio'
    )
  })

  it('returns an empty array for an empty list', () => {
    expect(mapMusicListToAnimeMusic([])).toEqual([])
  })

  it('omits audioUrl for a theme with no stored audio', () => {
    const [silent, playable, legacy] = mapMusicListToAnimeMusic([
      music({ id: 5, hasAudio: false }),
      music({ id: 6, hasAudio: true }),
      music({ id: 7 }),
    ])
    expect(silent.audioUrl).toBeUndefined()
    expect(playable.audioUrl).toBe('/media/music/6/audio')
    // Rows cached before the flag existed keep the previous behavior.
    expect(legacy.audioUrl).toBe('/media/music/7/audio')
  })
})
