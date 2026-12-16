import { describe, expect, it } from 'vitest'
import {
  buildBentoTiles,
  getDownloadName,
  getTileShape,
} from '@anime/components/anime-media-gallery/bento'
import { hasWholeRows } from '@anime/components/anime-media-gallery/packing'
import { animeMediaFixture } from '@anime/fixtures'
import type { AnimeMediaItem } from '@anime/types'

const item = (id: number, mediaType: string): AnimeMediaItem => ({
  id,
  mediaType,
  size: 'default',
  source: 'anilist',
  url: `/media/anime/1/${mediaType}/default/${id}`,
})

describe('getTileShape', () => {
  it('spans posters tall and backgrounds, banners and videos wide', () => {
    expect(getTileShape(item(1, 'poster'))).toBe('tall')
    expect(getTileShape(item(1, 'background'))).toBe('wide')
    expect(getTileShape(item(1, 'Banner'))).toBe('wide')
    expect(getTileShape(item(1, 'trailer'))).toBe('wide')
  })

  it('keeps logos and unknown kinds base', () => {
    expect(getTileShape(item(1, 'clearlogo'))).toBe('base')
    expect(getTileShape(item(1, 'fanart'))).toBe('base')
  })
})

describe('buildBentoTiles', () => {
  const kinds = (media: AnimeMediaItem[], limit?: number) =>
    buildBentoTiles(media, limit).map(({ shape }) => shape)
  const posters = (ids: number[]) => ids.map((id) => item(id, 'poster'))
  const backgrounds = (ids: number[]) => ids.map((id) => item(id, 'background'))

  it('features the trailer, else the first banner', () => {
    const [first] = buildBentoTiles([item(1, 'poster'), item(2, 'trailer')])
    expect(first).toEqual({ item: item(2, 'trailer'), shape: 'featured' })
    const tiles = buildBentoTiles([item(1, 'poster'), item(3, 'banner')])
    expect(tiles[0].item.id).toBe(3)
  })

  it('orders posters and wide tiles in P, W, P, W bands', () => {
    const tiles = buildBentoTiles([
      ...posters([1, 2, 3]),
      ...backgrounds([4, 5, 6, 7, 8]),
    ])
    // P W P W band, then the lone poster as a block beside two wide tiles
    expect(tiles.map(({ item: { id } }) => id)).toEqual([
      1, 4, 2, 5, 3, 6, 7, 8,
    ])
  })

  it('mixes large covers on alternate sides and leaves no holes', () => {
    const covers = Array.from({ length: 14 }, (_, id) => item(id + 3, 'volume'))
    const shapes = kinds([item(1, 'banner'), item(2, 'banner'), ...covers])
    expect(shapes).toEqual([
      'featured',
      ...['big', 'tall', 'tall', 'tall', 'tall'],
      'strip',
      ...['tall', 'tall', 'big', 'tall', 'tall'],
      ...['tall', 'tall', 'tall', 'tall'],
    ])
    expect(hasWholeRows(shapes)).toBe(true)
  })

  it('blocks a lone leftover poster next to two stacked wide tiles', () => {
    const tiles = buildBentoTiles([
      ...posters([1, 2, 3]),
      ...backgrounds([4, 5, 6, 7, 8, 9]),
    ])
    expect(tiles.map(({ shape }) => shape)).toEqual([
      'tall',
      'wide',
      'tall',
      'wide',
      'block',
      'wide',
      'wide',
      'wide',
      'wide',
    ])
  })

  it('never shrinks tiles to squares', () => {
    const shapes = kinds([...posters([1, 2, 3]), ...backgrounds([4, 5])])
    expect(shapes).not.toContain('base')
  })

  it('trims a limited view to the longest prefix without grid holes', () => {
    const media = [
      item(9, 'banner'),
      ...posters([1, 2, 3]),
      ...backgrounds([4, 5, 6, 7, 8]),
    ]
    // hero + P W P W + block W W, then the lone wide as a full-width strip
    expect(kinds(media, 9)).toEqual([
      'featured',
      'tall',
      'wide',
      'tall',
      'wide',
      'block',
      'wide',
      'wide',
      'strip',
    ])
  })

  it('ignores a non-positive limit', () => {
    expect(buildBentoTiles(animeMediaFixture, 0)).toHaveLength(
      animeMediaFixture.length
    )
  })

  it('returns no tiles for no media', () => {
    expect(buildBentoTiles([])).toEqual([])
  })
})

describe('getDownloadName', () => {
  it('slugs the title with kind and id', () => {
    expect(getDownloadName(item(42, 'Poster'), 'Cowboy Bebop: Tengoku!')).toBe(
      'cowboy-bebop-tengoku-poster-42'
    )
  })

  it('falls back to "anime" for a title with no letters', () => {
    expect(getDownloadName(item(7, 'banner'), '!!!')).toBe('anime-banner-7')
  })
})
