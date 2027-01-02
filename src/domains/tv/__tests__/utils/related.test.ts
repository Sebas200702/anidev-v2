import type { AnimeMusicItem, AnimeWatchOrderEntry } from '@anime/types'
import {
  mapCastCards,
  mapOrderCards,
  mapRelatedCard,
  mapThemeCards,
} from '@tv/utils/card-data'
import { describe, expect, it } from 'vitest'

const work = { malId: 7, title: 'Seven', imageUrl: '/seven.webp' }

describe('cards around a work', () => {
  it('leads to the TV page of each catalog', () => {
    expect(mapRelatedCard('anime', work, 'Sequel')).toMatchObject({
      href: '/tv/anime/7',
      meta: 'Sequel',
    })
    expect(mapRelatedCard('manga', work, '').href).toBe('/tv/manga/7')
  })

  it('numbers the seasons and marks the one on screen', () => {
    const entry = {
      ...work,
      position: 2,
      type: 'TV',
      premiered: null,
      smallImageUrl: '/img/small.webp',
      isCurrent: true,
    } as unknown as AnimeWatchOrderEntry
    expect(mapOrderCards([entry])[0]).toMatchObject({
      meta: '2 · TV',
      imageUrl: '/img/large.webp',
      isCurrent: true,
    })
  })

  it('leaves out the songs that cannot be played', () => {
    const song = { id: 1, title: 'A', coverUrl: '', artists: [{ name: 'B' }] }
    const themes = [
      { ...song, audioUrl: 'https://x.test/a' },
      { ...song, id: 2, audioUrl: null },
    ] as unknown as AnimeMusicItem[]
    expect(mapThemeCards(themes, () => 'Opening 1')).toMatchObject([
      { href: '/tv/music/1', meta: 'Opening 1 · B', shape: 'square' },
    ])
  })

  it('names the role of a character in the language of the page', () => {
    const cast = [{ malId: 3, name: 'C', role: 'Main' }] as never
    expect(mapCastCards(cast, () => 'Principal')).toMatchObject([
      { href: '/tv/character/3', meta: 'Principal' },
    ])
  })
})
