/**
 * A chapter is drawn with the cover of its volume, everywhere.
 *
 * @module domains/manga/__tests__/utils/manga-chapter-cover
 */
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import { createMangaItem } from '@player/utils/manga-item'
import { getSeedItems } from '@player/utils/next-chapter'
import { describe, expect, it } from 'vitest'

const item = (volume?: number | null) =>
  createMangaItem({
    malId: 2,
    chapterId: '1',
    chapterNumber: 1,
    language: 'en',
    title: 'Berserk',
    artworkUrl: '/poster.jpg',
    volume,
  })
const path = (url?: string) => url?.split('?')[0]

describe('chapter cover', () => {
  it('is the volume cover, or the manga cover without a volume', () => {
    expect(path(chapterCoverUrl(2, 5))).toBe('/media/manga/2/volume/5')
    expect(path(chapterCoverUrl(2, null))).toBe('/media/manga/2/cover/large')
  })

  it('is the artwork of the queue item once the volume is known', () => {
    expect(path(item(5).artworkUrl)).toBe('/media/manga/2/volume/5')
    expect(path(item(null).artworkUrl)).toBe('/media/manga/2/cover/large')
    expect(item().artworkUrl).toBe('/poster.jpg')
  })

  it('is its own for every chapter the page lines up', () => {
    const upcoming = JSON.stringify([
      { c: '2', n: 2, v: 1 },
      { c: '3', n: 3, v: 2 },
      { c: '4', n: 4, v: null },
    ])
    expect(
      getSeedItems({ upcoming }, item(1)).map((next) => path(next.artworkUrl))
    ).toEqual([
      '/media/manga/2/volume/1',
      '/media/manga/2/volume/2',
      '/media/manga/2/cover/large',
    ])
  })
})
