import { describe, expect, it } from 'vitest'
import {
  getGalleryFilters,
  getMediaCategory,
  getTileTrailerId,
  isTransparentArt,
} from '@anime/components/anime-media-gallery/helpers'
import type { AnimeMediaItem } from '@anime/types'

const item = (id: number, mediaType: string): AnimeMediaItem => ({
  id,
  mediaType,
  size: 'default',
  source: 'thetvdb',
  url: `/media/anime/1/${mediaType}/default/${id}`,
})

describe('getMediaCategory', () => {
  it('maps every asset type to its gallery category', () => {
    expect(
      ['poster', 'background', 'banner', 'trailer', 'clearart', 'clearlogo']
        .concat(['icon', 'Poster'])
        .map((type, id) => getMediaCategory(item(id, type)))
    ).toEqual([
      'posters',
      'backgrounds',
      'banners',
      'videos',
      'art',
      'art',
      'art',
      'posters',
    ])
  })
})

describe('isTransparentArt', () => {
  it('contains clear art, logos and icons instead of cropping them', () => {
    expect(isTransparentArt(item(1, 'clearlogo'))).toBe(true)
    expect(isTransparentArt(item(2, 'icon'))).toBe(true)
    expect(isTransparentArt(item(3, 'poster'))).toBe(false)
  })
})

describe('getGalleryFilters', () => {
  it('offers one chip per present type, in a fixed order, with counts', () => {
    const items = [
      item(1, 'icon'),
      item(2, 'background'),
      item(3, 'poster'),
      item(4, 'poster'),
      item(5, 'clearlogo'),
    ]

    expect(getGalleryFilters(items)).toEqual([
      { id: 'all', label: 'All', count: 5 },
      { id: 'posters', label: 'Posters', count: 2 },
      { id: 'backgrounds', label: 'Backgrounds', count: 1 },
      { id: 'art', label: 'Art & logos', count: 2 },
    ])
  })

  it('returns nothing for an empty gallery', () => {
    expect(getGalleryFilters([])).toEqual([])
  })
})

describe('getTileTrailerId', () => {
  const video = (url: string, source = 'youtube'): AnimeMediaItem => ({
    id: 2,
    mediaType: 'trailer',
    size: 'default',
    source,
    url,
  })

  it('uses the catalog id for the proxied YouTube trailer', () => {
    expect(
      getTileTrailerId(
        video('/media/anime/1/trailer/default/1?source=youtube'),
        'tR8YH0G67Rk'
      )
    ).toBe('tR8YH0G67Rk')
  })

  it('reads a direct YouTube URL and ignores images and other sources', () => {
    expect(getTileTrailerId(video('https://youtu.be/aB3xY9kLm2Q'), null)).toBe(
      'aB3xY9kLm2Q'
    )
    expect(
      getTileTrailerId(video('/media/anime/1/trailer/default/1', 'vimeo'), 'x')
    ).toBeUndefined()
    expect(
      getTileTrailerId({ ...video('/p.jpg'), mediaType: 'poster' }, 'x')
    ).toBeUndefined()
  })
})
