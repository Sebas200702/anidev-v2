import { describe, expect, it } from 'vitest'
import {
  collectProgress,
  getFollowingChapters,
  pickStartChapter,
} from '@manga/utils/manga-reading-plan'

// Newest first, like the chapter list.
const chapters = [5, 4, 3, 2, 1].map((number) => ({ id: number * 10, number }))

describe('pickStartChapter', () => {
  it('starts at the oldest chapter without progress', () => {
    expect(pickStartChapter(chapters, new Map())).toEqual({
      kind: 'start',
      chapter: chapters[4],
    })
  })

  it('continues at the furthest chapter with saved progress', () => {
    const progress = new Map([
      [20, 3],
      [30, 11],
    ])
    expect(pickStartChapter(chapters, progress)).toEqual({
      kind: 'continue',
      chapter: chapters[2],
      page: 11,
    })
  })

  it('ignores progress of chapters outside the list and page 0', () => {
    const progress = new Map([
      [999, 4],
      [20, 0],
    ])
    expect(pickStartChapter(chapters, progress).kind).toBe('start')
  })

  it('returns undefined chapter for an empty list', () => {
    expect(pickStartChapter([], new Map()).chapter).toBeUndefined()
  })
})

describe('getFollowingChapters', () => {
  it('lists the chapters after one in reading order', () => {
    expect(getFollowingChapters(chapters, 30, 5).map((c) => c.number)).toEqual([
      4, 5,
    ])
  })

  it('honours the limit and unknown starting ids', () => {
    expect(getFollowingChapters(chapters, 50, 2)).toEqual([])
    expect(getFollowingChapters(chapters, 10, 2).map((c) => c.number)).toEqual([
      2, 3,
    ])
    expect(getFollowingChapters(chapters, 20, 2).map((c) => c.number)).toEqual([
      3, 4,
    ])
    expect(getFollowingChapters(chapters, 777, 2)).toEqual([])
  })
})

describe('collectProgress', () => {
  it('keeps the saved pages of one manga', () => {
    const entries: [string, string | null][] = [
      ['anidev:manga:progress:api:2:20', '4'],
      ['anidev:manga:progress:api:2:30', '9'],
      ['anidev:manga:progress:api:7:20', '1'],
      ['other:key', '3'],
      ['anidev:manga:progress:api:2:40', 'x'],
    ]
    expect(collectProgress(entries, 2)).toEqual(
      new Map([
        [20, 4],
        [30, 9],
      ])
    )
  })
})
