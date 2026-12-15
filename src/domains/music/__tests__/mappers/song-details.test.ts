/**
 * Unit tests for the song details page view model.
 *
 * @module domains/music/__tests__/mappers/song-details
 */
import { mapSongDetails } from '@music/mappers/song-details'
import { describe, expect, it } from 'vitest'

import { songInput as input } from './song-details-fixture'

describe('mapSongDetails', () => {
  it('builds the hero lines from the theme of the anime', () => {
    const view = mapSongDetails(input)
    expect(view.kicker).toBe('Ending 1 · Sousou no Frieren')
    expect(view.subtitle).toBe('milet')
    expect(view.stat).toEqual({
      label: 'Theme',
      value: 'ED 1',
      note: '2 versions',
    })
  })

  it('fills the information rows, linking anime and artist', () => {
    expect(mapSongDetails(input).info).toEqual([
      { label: 'Type', value: 'Ending 1' },
      { label: 'Anime', value: 'Sousou no Frieren', href: '/anime/52991' },
      { label: 'Artist', value: 'milet', href: '/artist/4/milet' },
      { label: 'Episodes', value: '2-28' },
      { label: 'Versions', value: '2' },
      { label: 'Qualities', value: '1080p · 720p' },
    ])
  })

  it('lists versions, the other themes and the artist songs as song links', () => {
    const view = mapSongDetails(input)
    expect(view.versions).toEqual([
      { label: 'V1', resolutions: ['1080p', '720p'] },
      { label: 'V2', resolutions: ['720p'] },
    ])
    expect(view.themes).toEqual([
      {
        id: 10,
        title: 'Yuusha',
        label: 'OP 1',
        subtitle: 'YOASOBI',
        href: '/music/10/yuusha',
        imageUrl: '/cover/10',
        isCurrent: false,
      },
      {
        id: 11,
        title: 'Anytime Anywhere',
        label: 'ED 1',
        subtitle: 'milet',
        href: '/music/11/anytime-anywhere',
        imageUrl: '/cover/11',
        isCurrent: true,
      },
    ])
    expect(view.artistSongs).toEqual([
      { id: 20, title: 'Flare', href: '/music/20/flare', imageUrl: '/c20' },
    ])
    expect(view.stores).toEqual([
      { provider: 'spotify', label: 'Spotify', url: 'https://s' },
    ])
  })

  it('reads a song with no anime, theme or artist record', () => {
    const view = mapSongDetails({
      ...input,
      details: { ...input.details, typeCode: 'UNK', artist: [], versions: [] },
      anime: undefined,
      artistHref: undefined,
      themes: [],
      artistSongs: [],
      artist: null,
    })
    expect(view.kicker).toBe('Song')
    expect(view.artistEntity).toBeUndefined()
    expect(view.subtitle).toBeUndefined()
    expect(view.stat).toBeUndefined()
    expect(view.info).toEqual([])
  })
})
