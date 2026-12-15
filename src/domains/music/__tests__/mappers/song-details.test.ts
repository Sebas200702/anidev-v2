/**
 * Unit tests for the song details page view model.
 *
 * @module domains/music/__tests__/mappers/song-details
 */
import { mapSongDetails } from '@music/mappers/song-details'
import { describe, expect, it } from 'vitest'

const resolution = (label: string) => ({
  resolution: label,
  audioUrl: '/a',
  videoUrl: '/v',
  songId: 1,
})

const input = {
  musicId: 11,
  details: {
    title: 'Anytime Anywhere',
    typeCode: 'ED' as const,
    artist: [{ id: 4, name: 'milet', malId: 9 }],
    versions: [
      {
        musicId: 11,
        version: 1,
        versionId: 1,
        resolutions: [resolution('720p'), resolution('1080p')],
      },
      {
        musicId: 11,
        version: 2,
        versionId: 2,
        resolutions: [resolution('720')],
      },
    ],
    streams: [
      {
        provider: 'spotify',
        url: 'https://s',
        externalId: null,
        country: null,
      },
    ],
  },
  anime: { malId: 52991, title: 'Sousou no Frieren', href: '/anime/52991' },
  artistHref: '/artist/4/milet',
  themes: [
    {
      id: 10,
      title: 'Yuusha',
      type: 'OP',
      sequence: 1,
      episodes: null,
      artists: [{ name: 'YOASOBI', malId: null }],
      streams: [],
    },
    {
      id: 11,
      title: 'Anytime Anywhere',
      type: 'ED',
      sequence: 1,
      episodes: '2-28',
      artists: [{ name: 'milet', malId: null }],
      streams: [],
    },
  ],
  artistSongs: [
    { id: 11, title: 'Anytime Anywhere', coverUrl: null },
    { id: 20, title: 'Flare', coverUrl: '/c20' },
  ],
  coverFor: (id: number) => `/cover/${id}`,
  artist: {
    id: 4,
    name: 'milet',
    malId: 9,
    imageUrl: '/milet.jpg',
    backdropUrl: null,
    birthday: null,
    bio: 'Singer-songwriter.',
    info: [],
    links: [],
    themes: 13,
    openings: 4,
    endings: 9,
    anime: 11,
    years: [],
    undatedThemes: 0,
  },
}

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
