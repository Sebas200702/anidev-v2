import { describe, expect, it } from 'vitest'
import {
  collectProgress,
  getFollowingChapters,
  pickFirstChapter,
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

describe('collectProgress per account', () => {
  it('reads only the namespace of the prefix it is given', () => {
    const entries: [string, string | null][] = [
      ['anidev:manga:progress:user:a:api:2:20', '4'],
      ['anidev:manga:progress:user:b:api:2:30', '9'],
      ['anidev:manga:progress:guest:api:2:40', '1'],
    ]
    expect(
      collectProgress(entries, 2, 'anidev:manga:progress:user:a:')
    ).toEqual(new Map([[20, 4]]))
  })
})

describe("collectProgress with the reader's details keys", () => {
  it('ignores the details written beside each page and still resumes', () => {
    const entries: [string, string | null][] = [
      ['anidev:manga:progress:api:2:20', '4'],
      [
        'anidev:manga:progress-meta:api:2:20',
        '{"mangaId":2,"chapterId":"20","page":4,"pageCount":30,"updatedAt":1}',
      ],
    ]
    const progress = collectProgress(entries, 2)
    expect(progress).toEqual(new Map([[20, 4]]))
    expect(pickStartChapter([{ id: 20, number: 1 }], progress)).toEqual({
      kind: 'continue',
      chapter: { id: 20, number: 1 },
      page: 4,
    })
  })
})

describe('pickFirstChapter', () => {
  const ref = (id: number, number: number) => ({ id, number })

  it('picks the lowest number whatever the list order', () => {
    const asc = [ref(1, 1), ref(2, 2), ref(3, 3)]
    const shuffled = [ref(2, 2), ref(3, 3), ref(1, 1)]
    expect(pickFirstChapter(asc)?.id).toBe(1)
    expect(pickFirstChapter(shuffled)?.id).toBe(1)
    expect(pickFirstChapter([...asc].reverse())?.id).toBe(1)
  })

  it('treats decimal prologues as the first chapter', () => {
    const list = [ref(10, 1), ref(11, 0.2), ref(12, 0.1), ref(13, 2)]
    expect(pickFirstChapter(list)?.id).toBe(12)
  })

  it('ignores NaN numbers unless nothing else exists', () => {
    expect(pickFirstChapter([ref(1, Number.NaN), ref(2, 5)])?.id).toBe(2)
    expect(pickFirstChapter([ref(7, Number.NaN), ref(4, Number.NaN)])?.id).toBe(
      4
    )
  })

  it('breaks number ties with the lowest id', () => {
    expect(pickFirstChapter([ref(9, 1), ref(3, 1)])?.id).toBe(3)
  })

  it('returns undefined for an empty list', () => {
    expect(pickFirstChapter([])).toBeUndefined()
  })
})

describe('reading order independent of list order', () => {
  const asc = [1, 2, 3, 4, 5].map((number) => ({ id: number * 10, number }))

  it('starts at the oldest chapter of an ascending list', () => {
    expect(pickStartChapter(asc, new Map())).toEqual({
      kind: 'start',
      chapter: asc[0],
    })
  })

  it('lists following chapters of an ascending list', () => {
    expect(getFollowingChapters(asc, 20, 2).map(({ id }) => id)).toEqual([
      30, 40,
    ])
  })
})
