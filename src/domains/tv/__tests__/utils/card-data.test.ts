/** Specs of the cards of the three catalogs. */
import { describe, expect, it } from 'vitest'
import type { MangaCard } from '@manga/types'
import type { MusicCard } from '@music/types'
import { mapTvCards } from '@tv/utils/card-data'

const manga = {
  malId: 2,
  title: 'Seed',
  titleEnglish: 'Seed (EN)',
  score: 8.5,
  year: 2001,
  imageUrl: '/cover',
} as MangaCard
const song = {
  id: 7,
  title: 'Opening',
  artists: [{ name: 'A' }, { name: 'B' }],
  anime: { title: 'Show' },
  coverUrl: '/song',
  isPlayable: true,
} as unknown as MusicCard

describe('mapTvCards', () => {
  it('opens a manga in its TV page', () => {
    expect(mapTvCards('manga', [manga], 'de')).toEqual([
      expect.objectContaining({
        href: '/tv/manga/2',
        titleEnglish: 'Seed (EN)',
        meta: '★ 8,5 · 2001',
        shape: 'poster',
      }),
    ])
  })

  it('says who sings a song and where it is from', () => {
    expect(mapTvCards('music', [song])).toEqual([
      expect.objectContaining({
        href: '/tv/music/7',
        meta: 'A, B · Show',
        shape: 'square',
      }),
    ])
  })

  it('leaves out songs with nothing to play', () => {
    expect(mapTvCards('music', [{ ...song, isPlayable: false }])).toEqual([])
  })
})
