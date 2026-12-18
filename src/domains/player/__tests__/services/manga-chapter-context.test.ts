/**
 * Neighbours of a numbered chapter no source has.
 *
 * @module domains/player/__tests__/services/manga-chapter-context
 */
import { describe, expect, it } from 'vitest'
import { findChapterContext } from '@player/services/manga-session/chapters'

const chapter = (id: string, number: number) => ({
  chapterId: id,
  number,
  language: 'en',
  title: null,
  pageCount: null,
})

describe('findChapterContext', () => {
  it('finds the neighbours of a numbered chapter by number', () => {
    const list = [chapter('1', 1), chapter('2', 2), chapter('4', 4)]
    expect(findChapterContext(list, 'n3')).toEqual({
      number: 3,
      previous: list[1],
      next: list[2],
    })
  })
})
