/**
 * Unit tests for the upcoming-chapters queue rule.
 *
 * @module domains/player/__tests__/utils/next-chapter
 */
import { createMangaItem } from '@player/utils/manga-item'
import { pickNextChaptersToEnqueue } from '@player/utils/next-chapter'
import { describe, expect, it } from 'vitest'

const chapter = (number: number, language = 'en') => ({
  chapterId: `c${number}`,
  number,
  language,
  title: null,
  pageCount: null,
})

const newestFirst = [5, 4, 3, 2, 1].map((n) => chapter(n))

const current = createMangaItem({
  malId: 2,
  chapterId: 'c2',
  chapterNumber: 2,
  language: 'en',
  title: 'Berserk',
  artworkUrl: '/cover.jpg',
  mangaType: 'manga',
})

const pick = (overrides: Record<string, unknown> = {}) =>
  pickNextChaptersToEnqueue({
    current,
    chapters: newestFirst,
    queuedResourceIds: [current.resourceId],
    ...overrides,
  })

describe('pickNextChaptersToEnqueue', () => {
  it('returns the chapters after the current one in reading order', () => {
    expect(pick().map((item) => item.resourceId)).toEqual([
      'manga:c3',
      'manga:c4',
      'manga:c5',
    ])
  })

  it('builds playable items of the same manga and language', () => {
    const [item] = pick()
    expect(item).toMatchObject({
      kind: 'manga',
      title: 'Berserk',
      subtitle: 'Ch. 3',
      artworkUrl: '/cover.jpg',
      payload: {
        mangaId: '2',
        chapterId: 'c3',
        language: 'en',
        mangaType: 'manga',
      },
    })
  })

  it('caps the batch at the limit', () => {
    expect(pick({ limit: 2 })).toHaveLength(2)
  })

  it('skips chapters that are already queued', () => {
    const ids = ['manga:c2', 'manga:c4']
    expect(
      pick({ queuedResourceIds: ids }).map((item) => item.resourceId)
    ).toEqual(['manga:c3', 'manga:c5'])
  })

  it('returns nothing after the last chapter', () => {
    const last = {
      ...current,
      payload: { ...current.payload, chapterId: 'c5' },
    }
    expect(pick({ current: last })).toEqual([])
  })

  it('returns nothing when the current chapter is not in the list', () => {
    expect(pick({ chapters: [chapter(8), chapter(9)] })).toEqual([])
  })

  it('never leaks another manga into the queue', () => {
    expect(pick({ pageMangaId: '99' })).toEqual([])
    expect(pick({ pageMangaId: '2' })).toHaveLength(3)
  })

  it('ignores chapters of another language', () => {
    const mixed = [chapter(3, 'es'), chapter(4), chapter(2)]
    expect(pick({ chapters: mixed }).map((i) => i.resourceId)).toEqual([
      'manga:c4',
    ])
  })

  it('does nothing for a current item that is not a chapter', () => {
    const song = { ...current, kind: 'music' } as never
    expect(pick({ current: song })).toEqual([])
    expect(pick({ current: undefined })).toEqual([])
  })

  it('keeps gaps and decimals in reading order', () => {
    const odd = [chapter(10), chapter(4.5), chapter(2), chapter(4)]
    expect(pick({ chapters: odd }).map((i) => i.resourceId)).toEqual([
      'manga:c4',
      'manga:c4.5',
      'manga:c10',
    ])
  })
})

describe('pickNextChaptersToEnqueue pagination', () => {
  const many = Array.from({ length: 1200 }, (_, index) => chapter(index + 1))
  it('queues one page of 100 chapters out of 1200', () => {
    const picked = pick({ chapters: many })
    expect(picked).toHaveLength(100)
    expect(picked[0]?.resourceId).toBe('manga:c3')
  })
  it('queues the next page without repeating the first', () => {
    const first = pick({ chapters: many })
    const queued = [current.resourceId, ...first.map((i) => i.resourceId)]
    const second = pick({ chapters: many, queuedResourceIds: queued })
    expect(second[0]?.resourceId).toBe('manga:c103')
    expect(second).toHaveLength(100)
  })
})
