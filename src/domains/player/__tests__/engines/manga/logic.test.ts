import { describe, expect, it } from 'vitest'
import {
  buildSpreads,
  clampPage,
  defaultDirection,
  defaultMode,
  diffWindow,
  findSameNumber,
  preloadWindow,
} from '@player/engines/manga'

const pages = (wide: number[] = [], count = 6) =>
  Array.from({ length: count }, (_, index) => ({
    index,
    url: `/p/${index}`,
    width: wide.includes(index) ? 1600 : 800,
    height: 1200,
  }))

describe('reading defaults', () => {
  it('derives direction and mode from the manga type', () => {
    expect(defaultDirection('manga')).toBe('rtl')
    expect(defaultDirection(undefined)).toBe('rtl')
    expect(defaultDirection('manhwa')).toBe('vertical')
    expect(defaultDirection('comic')).toBe('ltr')
    expect(defaultMode('vertical')).toBe('vertical')
    expect(defaultMode('rtl')).toBe('single')
  })
})

describe('buildSpreads', () => {
  it('keeps the cover alone, pairs the rest and isolates wide pages', () => {
    expect(buildSpreads(pages([3]))).toEqual([[0], [1, 2], [3], [4, 5]])
  })

  it('treats pages of unknown size as regular', () => {
    const unknown = [0, 1, 2].map((index) => ({ index, url: `/p/${index}` }))
    expect(buildSpreads(unknown)).toEqual([[0], [1, 2]])
  })
})

describe('preloadWindow', () => {
  it('covers N ahead and 1 behind, clamped to the chapter', () => {
    expect(preloadWindow(5, 20, 3, 1)).toEqual([4, 5, 6, 7, 8])
    expect(preloadWindow(0, 2, 3, 1)).toEqual([0, 1])
    expect(preloadWindow(0, 0, 3, 1)).toEqual([])
  })

  it('diffs two windows into pages to load and release', () => {
    expect(diffWindow([4, 5, 6], [5, 6, 7])).toEqual({
      load: [7],
      release: [4],
    })
  })
})

describe('findSameNumber', () => {
  const chapter = (chapterId: string, number: number) => ({
    chapterId,
    number,
    language: 'es',
    title: null,
    pageCount: null,
  })

  it('matches the chapter number, decimals included', () => {
    const list = [chapter('a', 1), chapter('b', 10.5)]
    expect(findSameNumber(list, 10.5)?.chapterId).toBe('b')
    expect(findSameNumber(list, 2)).toBeNull()
  })
})

describe('clampPage', () => {
  it('always returns an integer inside the chapter', () => {
    expect(clampPage(24.952, 40)).toBe(24)
    expect(clampPage(-3.2, 40)).toBe(0)
    expect(clampPage(99.9, 40)).toBe(39)
    expect(clampPage(Number.NaN, 40)).toBe(0)
    expect(clampPage(5, 0)).toBe(0)
  })
})
