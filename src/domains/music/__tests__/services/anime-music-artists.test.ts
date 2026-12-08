/**
 * Tests for {@link attachArtists}.
 *
 * @module domains/music/__tests__/services/anime-music-artists
 */
import { describe, expect, it } from 'vitest'
import { attachArtists } from '@music/services/anime-music/helpers'

const THEMES = [
  { id: 1, title: 'again', type: 'OP', sequence: 1, episodes: null },
  { id: 2, title: 'Uso', type: 'ED', sequence: 1, episodes: null },
]

describe('attachArtists', () => {
  it('groups artist rows under their theme, keeping name and malId', () => {
    const result = attachArtists(THEMES, [
      { name: 'Yui', malId: 5287, musicId: 1 },
      { name: 'SID', malId: null, musicId: 2 },
      { name: 'Guest', malId: 9, musicId: 2 },
    ])

    expect(result.map(({ artists }) => artists)).toEqual([
      [{ name: 'Yui', malId: 5287 }],
      [
        { name: 'SID', malId: null },
        { name: 'Guest', malId: 9 },
      ],
    ])
  })

  it('gives a theme without artist rows an empty list', () => {
    expect(attachArtists(THEMES, [])[0]).toEqual({ ...THEMES[0], artists: [] })
  })

  it('keeps one credit per artist when alias rows share a MAL id', () => {
    const [theme] = attachArtists(THEMES, [
      { name: 'Shouko Nakagawa', malId: 7, musicId: 1 },
      { name: 'Shoko Nakagawa', malId: 7, musicId: 1 },
      { name: 'SID', malId: null, musicId: 1 },
      { name: 'SID', malId: null, musicId: 1 },
    ])

    expect(theme.artists).toEqual([
      { name: 'Shouko Nakagawa', malId: 7 },
      { name: 'SID', malId: null },
    ])
  })

  it('drops an unlinked romanization variant of a linked artist', () => {
    const [theme] = attachArtists(THEMES, [
      { name: 'Shouko Nakagawa', malId: 5110, musicId: 1 },
      { name: 'Shoko Nakagawa', malId: null, musicId: 1 },
      { name: 'Nakagawa Shouko', malId: null, musicId: 1 },
      { name: 'Guest Band', malId: null, musicId: 1 },
    ])

    expect(theme.artists).toEqual([
      { name: 'Shouko Nakagawa', malId: 5110 },
      { name: 'Guest Band', malId: null },
    ])
  })
})
