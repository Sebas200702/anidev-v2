import { describe, expect, it } from 'vitest'
import {
  groupFavorites,
  toAnimeFavorite,
  toMangaFavorite,
  toMusicFavorite,
} from '@user/mappers/favorite-item'

describe('favorite items', () => {
  it('describes an anime, a manga and a song the same way', () => {
    const anime = toAnimeFavorite({
      malId: 1,
      title: 'Sousou no Frieren',
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
      imageUrl: '/media/anime/1/poster/large',
      score: 8.75,
      type: 'TV',
      year: 1998,
      episodes: 26,
    })
    expect(anime).toEqual({
      key: 'anime:1',
      title: 'Sousou no Frieren',
      titleEnglish: "Frieren: Beyond Journey's End",
      titleJapanese: '葬送のフリーレン',
      artist: '',
      meta: 'TV · 1998 · 26 EP',
      imageUrl: '/media/anime/1/poster/large?w=320',
      score: '8.8',
    })
    const manga = toMangaFavorite({
      malId: 2,
      title: 'Berserk',
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
      imageUrl: '/media/manga/2/cover/large',
      score: null,
      type: 'manga',
      year: 0,
      chapters: null,
    })
    expect(manga).toMatchObject({
      key: 'manga:2',
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
      meta: 'manga',
      score: '',
    })
    const song = toMusicFavorite({
      id: 7,
      title: 'Tank!',
      coverUrl: '/media/music/7/cover?w=160',
      artists: [{ name: 'Seatbelts' }],
      anime: { title: 'Cowboy Bebop' },
    })
    expect(song).toMatchObject({
      key: 'music:7',
      artist: 'Seatbelts',
      meta: 'Cowboy Bebop',
      imageUrl: '/media/music/7/cover?w=320',
    })
  })
})

describe('groupFavorites', () => {
  const item = (id: number) => ({
    key: `anime:${id}`,
    title: `${id}`,
    artist: '',
    meta: '',
    imageUrl: '',
    score: '',
  })

  it('shows each item once and drops the groups left empty', () => {
    const groups = groupFavorites(
      [
        { title: 'Popular', items: [item(1), item(2), item(3)] },
        { title: 'Drama', items: [item(1), item(4)] },
        { title: 'Action', items: [item(2)] },
      ],
      2
    )
    expect(groups.map(({ title, items }) => [title, items.length])).toEqual([
      ['Popular', 2],
      ['Drama', 1],
    ])
  })
})
