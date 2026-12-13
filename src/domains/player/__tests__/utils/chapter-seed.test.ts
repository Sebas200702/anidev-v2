/**
 * The chapter seed a manga page embeds in its dock.
 *
 * @module domains/player/__tests__/utils/chapter-seed
 */
import { createMangaItem } from '@player/utils/manga-item'
import {
  buildChapterSeed,
  getSeedItems,
  readChapterSeed,
  serializeChapterSeed,
} from '@player/utils/next-chapter'
import { describe, expect, it } from 'vitest'

const info = (number: number, language = 'en') => ({
  chapterId: `c${number}`,
  number,
  language,
  title: null,
  pageCount: null,
})

const current = createMangaItem({
  malId: 2,
  chapterId: 'c2',
  chapterNumber: 2,
  language: 'en',
  title: 'Berserk',
  mangaType: 'manga',
})

const list = [5, 1, 4, 2, 3, 4].map((n) => info(n))

describe('buildChapterSeed', () => {
  it('orders chapters after the current one ascending, deduped', () => {
    expect(buildChapterSeed(current, list).map((e) => e.n)).toEqual([3, 4, 5])
  })

  it('keeps only the current language', () => {
    const mixed = [...list, info(3, 'es')]
    expect(buildChapterSeed(current, mixed)).toHaveLength(3)
  })

  it('caps the seed to one page of the queue', () => {
    const many = Array.from({ length: 300 }, (_, i) => info(i + 1))
    expect(buildChapterSeed(current, many)).toHaveLength(100)
  })

  it('is empty when the current chapter is not listed', () => {
    expect(buildChapterSeed(current, [info(7)])).toEqual([])
  })
})

describe('seed round trip', () => {
  const upcoming = serializeChapterSeed(buildChapterSeed(current, list))

  it('serializes nothing when nothing follows', () => {
    expect(serializeChapterSeed([])).toBeUndefined()
  })

  it('reads back the same chapters as queue items', () => {
    const items = getSeedItems({ upcoming }, current)
    expect(items.map((item) => item.resourceId)).toEqual([
      'manga:c3',
      'manga:c4',
      'manga:c5',
    ])
    expect(items[0]?.title).toBe('Berserk')
  })

  it('starts the read list with the dock chapter', () => {
    expect(readChapterSeed({ upcoming }, current)[0]).toMatchObject({
      chapterId: 'c2',
      number: 2,
    })
  })

  it('drops malformed JSON and other kinds', () => {
    expect(readChapterSeed({ upcoming: '{' }, current)).toEqual([])
    expect(readChapterSeed({ upcoming: '[{"c":1}]' }, current)).toHaveLength(1)
    expect(readChapterSeed({ upcoming }, null)).toEqual([])
  })
})
