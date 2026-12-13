/**
 * Tests for {@link mapMusicPage}: labels, hrefs, versions, hidden blocks and
 * the SEO values of a song page. Pure, no mocks.
 *
 * @module domains/music/__tests__/mappers/music-page
 */
import { describe, expect, it } from 'vitest'
import { mapMusicPage } from '@music/mappers/music-page'
import type { MapMusicPageInput } from '@music/mappers/music-page'

const card = (id: number, title: string, anime: string) => ({
  id,
  title,
  type: 'ending' as const,
  typeCode: 'ED' as const,
  artists: [{ name: 'milet', malId: 49523 }],
  coverUrl: `/c/${id}`,
  audioUrl: `/a/${id}`,
  streams: [],
  anime: { malId: 1, title: anime },
})

const base = (): MapMusicPageInput => ({
  details: {
    title: 'Anytime Anywhere',
    type: 'ending',
    typeCode: 'ED',
    artist: [{ name: 'milet', malId: 49523 }],
    streams: [
      {
        provider: 'spotify',
        url: 'https://open.spotify.com/track/1',
        externalId: '1',
        country: null,
      },
      {
        provider: 'napster',
        url: 'https://n.example/1',
        externalId: null,
        country: null,
      },
    ],
    versions: [
      {
        musicId: 12476,
        version: 1,
        versionId: 10,
        resolutions: [
          { resolution: '720p', audioUrl: 'a', videoUrl: 'v', songId: 1 },
          { resolution: '1080p', audioUrl: 'a', videoUrl: 'v', songId: 2 },
        ],
      },
      {
        musicId: 12476,
        version: 2,
        versionId: 11,
        resolutions: [
          { resolution: '720p', audioUrl: 'a', videoUrl: '', songId: 3 },
        ],
      },
    ],
  },
  music: {
    id: 12476,
    title: 'Anytime Anywhere',
    type: 'ED',
    album: 'Anytime Anywhere',
    duration: 89,
    releaseDate: '2023-11-22',
    lyrics: null,
    source: 'mal',
  },
  anime: [
    {
      malId: 52991,
      title: 'Sousou no Frieren',
      titleJapanese: '葬送のフリーレン',
      type: 'TV',
      episodeCount: 28,
      year: 2023,
      season: 'fall',
      sequence: 1,
      episodes: '2-28',
    },
  ],
  lyrics: null,
  playCount: 1250,
  like: { likeCount: 7, isLiked: true },
  playlists: [
    {
      id: 4,
      name: 'Temporada Otoño 2023',
      ownerKind: 'system',
      trackCount: 64,
    },
    { id: 9, name: 'Endings', ownerKind: 'user', trackCount: 24 },
  ],
  artistSongs: {
    total: 13,
    list: [
      card(12476, 'Anytime Anywhere', 'Sousou no Frieren'),
      card(5, 'Flare', 'Ousama Ranking'),
    ],
  },
  animeThemes: [
    {
      id: 12475,
      title: 'Yuusha',
      type: 'OP',
      sequence: 1,
      episodes: null,
      artists: [{ name: 'YOASOBI', malId: 53823 }],
      streams: [],
    },
    {
      id: 12476,
      title: 'Anytime Anywhere',
      type: 'ED',
      sequence: 1,
      episodes: '2-28',
      artists: [{ name: 'milet', malId: 49523 }],
      streams: [],
    },
  ],
})

describe('mapMusicPage', () => {
  it('builds the identity: href, slug, kind, badge and credits', () => {
    const page = mapMusicPage(base())
    expect(page).toMatchObject({
      id: 12476,
      slug: 'anytime-anywhere',
      href: '/music/12476/anytime-anywhere',
      kindLabel: 'Ending 1',
      badge: 'ED 1',
      duration: '1:29',
      durationSeconds: 89,
      releaseYear: 2023,
      album: 'Anytime Anywhere',
    })
    expect(page.artists).toEqual([
      { name: 'milet', href: '/music/artists/49523/milet' },
    ])
    expect(page.coverUrl).toContain('/media/music/12476/cover')
  })

  it('links the anime', () => {
    const { anime } = mapMusicPage(base())
    expect(anime).toMatchObject({
      malId: 52991,
      href: '/anime/52991/sousou-no-frieren',
      summary: 'TV · 28 episodios',
      seasonLabel: 'Otoño 2023',
      japaneseTitle: '葬送のフリーレン',
    })
  })

  it('shows the stored episodes text and hides it when empty', () => {
    const withText = mapMusicPage(base())
    expect(withText.appearances[0]).toMatchObject({
      badge: 'ED 1',
      episodesText: 'Episodios 2-28',
    })
    const input = base()
    input.anime[0].episodes = ''
    expect(mapMusicPage(input).appearances[0].episodesText).toBeUndefined()
  })

  it('maps versions with the files of each resolution, best first', () => {
    const page = mapMusicPage(base())
    expect(page.versions).toEqual([
      {
        number: 1,
        label: 'Versión 1',
        resolutions: [
          { label: '1080p', value: '1080p', hasAudio: true, hasVideo: true },
          { label: '720p', value: '720p', hasAudio: true, hasVideo: true },
        ],
      },
      {
        number: 2,
        label: 'Versión 2',
        resolutions: [
          { label: '720p', value: '720p', hasAudio: true, hasVideo: false },
        ],
      },
    ])
    expect(page.hasFiles).toBe(true)
    expect(page.hasVideo).toBe(true)
    expect(page.resolutionsLabel).toBe('1080p · 720p')
  })

  it('writes a bare resolution number as 720p, keeping the stored value', () => {
    const input = base()
    input.details.versions[0].resolutions[0].resolution = '720'
    const [first] = mapMusicPage(input).versions
    expect(first.resolutions.at(-1)).toMatchObject({
      label: '720p',
      value: '720',
    })
  })

  it('reports no files when there is no version', () => {
    const input = base()
    input.details.versions = []
    const page = mapMusicPage(input)
    expect(page.hasFiles).toBe(false)
    expect(page.versions).toEqual([])
    expect(page.resolutionsLabel).toBeUndefined()
  })

  it('keeps only known stores, Spotify first', () => {
    expect(mapMusicPage(base()).stores).toEqual([
      {
        provider: 'spotify',
        label: 'Spotify',
        url: 'https://open.spotify.com/track/1',
      },
    ])
  })

  it('links each playlist to its page', () => {
    expect(mapMusicPage(base()).playlists).toEqual([
      {
        id: 4,
        name: 'Temporada Otoño 2023',
        href: '/playlists/4/temporada-oto%C3%B1o-2023',
        caption: 'Generada · 64 temas',
      },
      {
        id: 9,
        name: 'Endings',
        href: '/playlists/9/endings',
        caption: 'Playlist · 24 temas',
      },
    ])
  })

  it('drops the current song from the artist list and marks it in the themes', () => {
    const page = mapMusicPage(base())
    expect(page.artistSongs?.items.map((song) => song.id)).toEqual([5])
    expect(page.artistSongs).toMatchObject({
      title: 'Más de milet',
      total: 13,
    })
    expect(page.artistSongs?.items[0]).toMatchObject({
      href: '/music/5/flare',
      badge: 'ED',
      animeTitle: 'Ousama Ranking',
    })
    const themes = page.animeSongs?.items ?? []
    expect(themes.map((song) => [song.id, song.isCurrent])).toEqual([
      [12475, false],
      [12476, true],
    ])
    expect(themes[0].badge).toBe('OP 1')
    expect(page.animeSongs?.title).toBe('Temas de Sousou no Frieren')
  })

  it('hides the artist block without a credited artist', () => {
    const input = base()
    input.details.artist = []
    input.artistSongs = null
    const page = mapMusicPage(input)
    expect(page.artists).toEqual([])
    expect(page.artistSongs).toBeNull()
  })

  it('works without an anime: no hero anime, no appearances, no theme list', () => {
    const input = base()
    input.anime = []
    input.animeThemes = null
    const page = mapMusicPage(input)
    expect(page.anime).toBeNull()
    expect(page.appearances).toEqual([])
    expect(page.animeSongs).toBeNull()
  })

  it('writes the SEO title, description, canonical path and image', () => {
    const { seo } = mapMusicPage(base())
    expect(seo.title).toBe('Anytime Anywhere - milet - AniDev')
    expect(seo.description).toContain('Anytime Anywhere')
    expect(seo.description).toContain('Sousou no Frieren')
    expect(seo.canonicalPath).toBe('/music/12476/anytime-anywhere')
    expect(seo.imageUrl).toContain('/media/music/12476/cover')
  })

  it('carries the counts and the viewer like state', () => {
    expect(mapMusicPage(base())).toMatchObject({
      playCount: 1250,
      likeCount: 7,
      isLiked: true,
    })
  })
})
