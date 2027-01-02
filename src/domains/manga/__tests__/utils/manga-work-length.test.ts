/**
 * Unit tests for the check of reading chapters against the work length.
 *
 * @module domains/manga/__tests__/utils/manga-work-length
 */
import { describe, expect, it } from 'vitest'
import { keepWorkChapters, lastChapterOf } from '@manga/utils/manga-work-length'

const rows = (provider: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    provider,
    number: `${from + i}.00`,
  }))
const finished = { status: 'finished', type: 'manga', chapters: 20 }

describe('lastChapterOf', () => {
  it('only trusts the total of a finished work that is not seasonal', () => {
    expect(lastChapterOf(finished)).toBe(20)
    expect(lastChapterOf(finished, 22)).toBe(22)
    expect(
      lastChapterOf({ ...finished, status: 'currently_publishing' })
    ).toBeUndefined()
    expect(lastChapterOf({ ...finished, type: 'manhwa' })).toBeUndefined()
    expect(lastChapterOf({ ...finished, chapters: 0 })).toBeUndefined()
  })
})

describe('keepWorkChapters', () => {
  it('drops a stray chapter far past the end', () => {
    const real = rows('a', 1, 21)
    expect(keepWorkChapters([...real, ...rows('a', 200, 200)], 20)).toEqual(
      real
    )
  })

  it('drops only the provider that matched another work', () => {
    const real = rows('a', 1, 1)
    expect(keepWorkChapters([...real, ...rows('b', 1, 700)], 1)).toEqual(real)
  })

  it('keeps another numbering and works of unknown length', () => {
    const other = rows('a', 1, 35)
    const renumbered = [...rows('a', 1, 20), ...rows('a', 40, 60)]
    expect(keepWorkChapters(other, 20)).toEqual(other)
    expect(keepWorkChapters(renumbered, 20)).toEqual(renumbered)
    expect(keepWorkChapters(rows('a', 40, 42), 20)).toHaveLength(3)
    expect(keepWorkChapters(rows('a', 1, 900), undefined)).toHaveLength(900)
  })
})
