/**
 * Unit tests for the song page blocks mapper.
 *
 * @module domains/music/__tests__/mappers/song-page-blocks
 */
import { mapSongPageBlocks } from '@music/mappers/song-page-blocks'
import type { ArtistDetail } from '@music/types'
import { describe, expect, it } from 'vitest'

const theme = (
  id: number,
  type: string,
  sequence: number | null,
  title: string
) => ({
  id,
  title,
  type,
  sequence,
  episodes: null,
  artists: [{ name: id === 2 ? 'Yorushika' : 'YOASOBI', malId: null }],
  streams: [],
})

const artist = {
  id: 5088,
  name: 'YOASOBI',
  malId: 53823,
  imageUrl: '/media/staff/53823/poster?size=large',
  birthday: 'Nov 20, 2019',
  bio: 'YOASOBI is a Japanese music duo.',
  themes: 20,
  anime: 11,
} as unknown as ArtistDetail

const base = {
  musicId: 1,
  title: 'Yuusha',
  typeCode: 'OP',
  artistNames: 'YOASOBI',
  coverUrl: '/media/music/1/cover',
  versions: 2,
  anime: { title: 'Sousou no Frieren', href: '/anime/52991/sousou-no-frieren' },
  themes: [
    theme(3, 'ED', 1, 'Anytime Anywhere'),
    theme(1, 'OP', 1, 'Yuusha'),
    theme(2, 'OP', 2, 'Haru'),
  ],
  coverFor: (id: number) => `/media/music/${id}/cover?w=64`,
  artist,
  artistHref: '/artist/5088/yoasobi',
  artistSongs: [
    { id: 1, title: 'Yuusha', coverUrl: '/c1' },
    { id: 9, title: 'Idol', coverUrl: '/c9' },
  ],
}

describe('mapSongPageBlocks', () => {
  it('adds the album and release date when known', () => {
    const { context } = mapSongPageBlocks({
      ...base,
      album: 'The Book',
      releaseDate: '2023-09-29',
    })
    expect(context.meta.slice(3)).toEqual([
      { icon: 'book', label: 'The Book' },
      { icon: 'calendar', label: 'September 29, 2023' },
    ])
  })

  it('describes the song in the item context', () => {
    const { context } = mapSongPageBlocks(base)
    expect(context).toMatchObject({
      kind: 'song',
      aspect: 'square',
      code: 'OP 1',
      title: 'Yuusha',
      imageUrl: '/media/music/1/cover',
      description: null,
    })
    expect(context.meta).toEqual([
      { icon: 'artist', label: 'YOASOBI' },
      { icon: 'tv', label: 'Sousou no Frieren' },
      { icon: 'music', label: '2 versions' },
    ])
  })

  it('walks the anime themes openings first for the neighbour cards', () => {
    const { context } = mapSongPageBlocks(base)
    expect(context.nav).toEqual({
      previous: undefined,
      next: {
        label: 'OP 2 · Next',
        title: 'Haru — Yorushika',
        href: '/music/2/haru',
        imageUrl: '/media/music/2/cover?w=64',
      },
    })
  })

  it('describes the artist from the staff record', () => {
    const { entity } = mapSongPageBlocks(base)
    expect(entity).toMatchObject({
      kind: 'artist',
      title: 'YOASOBI',
      href: '/artist/5088/yoasobi',
      imageUrl: '/media/staff/53823/poster?size=large',
      synopsis: 'YOASOBI is a Japanese music duo.',
      thumbs: [{ title: 'Idol', href: '/music/9/idol', imageUrl: '/c9' }],
    })
    expect(entity?.meta).toEqual([
      { icon: 'calendar', label: 'Since Nov 20, 2019' },
      { icon: 'music', label: '20 songs' },
      { icon: 'tv', label: '11 anime' },
    ])
  })

  it('draws the anime themes as a path, openings first', () => {
    const themes = [
      { ...theme(3, 'ED', 1, 'Anytime Anywhere'), episodes: 'eps 1-28' },
      { ...theme(1, 'OP', 1, 'Yuusha'), episodes: '1-16' },
      theme(2, 'OP', 2, 'Haru'),
    ]
    const { themePath } = mapSongPageBlocks({
      ...base,
      musicId: 2,
      themes,
      anime: { ...base.anime, imageUrl: '/poster' },
    })
    expect(themePath?.anime).toEqual({
      title: 'Sousou no Frieren',
      href: '/anime/52991/sousou-no-frieren',
      imageUrl: '/poster',
      summary: '2 openings · 1 ending',
    })
    expect(themePath?.note).toBe("You're on 2 of 3, openings first")
    expect(
      themePath?.entries.map(({ position, title, meta, isCurrent }) => ({
        position,
        title,
        meta,
        isCurrent,
      }))
    ).toEqual([
      {
        position: 1,
        title: 'Yuusha',
        meta: 'OP 1 · Eps 1-16',
        isCurrent: false,
      },
      { position: 2, title: 'Haru', meta: 'OP 2', isCurrent: true },
      {
        position: 3,
        title: 'Anytime Anywhere',
        meta: 'ED 1 · Eps 1-28',
        isCurrent: false,
      },
    ])
  })

  it('has no theme path for a single theme or a song outside the list', () => {
    const only = mapSongPageBlocks({ ...base, themes: base.themes.slice(1, 2) })
    expect(only.themePath).toBeUndefined()
    expect(
      mapSongPageBlocks({ ...base, musicId: 99 }).themePath
    ).toBeUndefined()
  })

  it('has no entity card without an artist record', () => {
    expect(mapSongPageBlocks({ ...base, artist: null }).entity).toBeUndefined()
  })
})
