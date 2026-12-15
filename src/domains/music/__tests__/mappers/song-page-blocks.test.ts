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
  it('describes the song in the item context', () => {
    const { context } = mapSongPageBlocks(base)
    expect(context).toMatchObject({
      kind: 'song',
      aspect: 'square',
      kicker: 'This song · Opening',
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
        href: '/music/2/play',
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

  it('has no entity card without an artist record', () => {
    expect(mapSongPageBlocks({ ...base, artist: null }).entity).toBeUndefined()
  })
})
