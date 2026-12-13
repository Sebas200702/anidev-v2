import { describe, expect, it } from 'vitest'
import {
  CHAPTER_PAGE_SIZE,
  paginateChapters,
  parseChapterPage,
} from '@manga/utils/manga-chapter-paging'

const chapters = Array.from({ length: 250 }, (_, index) => ({
  id: index,
  number: 250 - index,
}))

describe('paginateChapters', () => {
  it('slices 100 chapters per page', () => {
    const { items, page, pageCount, total } = paginateChapters(chapters, 1)
    expect(CHAPTER_PAGE_SIZE).toBe(100)
    expect(items).toHaveLength(100)
    expect([page, pageCount, total]).toEqual([1, 3, 250])
  })

  it('keeps the remainder on the last page', () => {
    const { items, page } = paginateChapters(chapters, 3)
    expect(items).toHaveLength(50)
    expect(page).toBe(3)
    expect(items[0]?.id).toBe(200)
  })

  it('clamps out-of-range pages', () => {
    expect(paginateChapters(chapters, 99).page).toBe(3)
    expect(paginateChapters(chapters, 0).page).toBe(1)
  })

  it('reports a single empty page for no chapters', () => {
    expect(paginateChapters([], 1)).toMatchObject({ items: [], pageCount: 1 })
  })
})

describe('parseChapterPage', () => {
  it('reads positive integers and defaults to 1', () => {
    expect(parseChapterPage('3')).toBe(3)
    expect(parseChapterPage(null)).toBe(1)
    expect(parseChapterPage('abc')).toBe(1)
    expect(parseChapterPage('-2')).toBe(1)
    expect(parseChapterPage('2.5')).toBe(1)
  })
})
