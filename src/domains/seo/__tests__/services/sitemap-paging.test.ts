import { describe, expect, it } from 'vitest'
import {
  afterIdOf,
  pageCountOf,
  sliceRows,
  untilIdOf,
} from '@seo/services/sitemap-segments/paging'

describe('pageCountOf', () => {
  it('is at least one page, even with no rows', () => {
    expect(pageCountOf({ boundaries: [], hasTail: false })).toBe(1)
    expect(pageCountOf({ boundaries: [], hasTail: true })).toBe(1)
  })

  it('counts a full last page (no tail) without an extra page', () => {
    expect(pageCountOf({ boundaries: [10, 20], hasTail: false })).toBe(2)
  })

  it('adds one page for the rows after the last boundary', () => {
    expect(pageCountOf({ boundaries: [10, 20], hasTail: true })).toBe(3)
  })
})

describe('afterIdOf', () => {
  const layout = { boundaries: [10, 20], hasTail: true }

  it('starts page 1 from the beginning', () => {
    expect(afterIdOf(layout, 1)).toBeNull()
  })

  it('starts page n after the id that closes page n-1', () => {
    expect(afterIdOf(layout, 2)).toBe(10)
    expect(afterIdOf(layout, 3)).toBe(20)
  })

  it('has no start for a page past the layout', () => {
    expect(afterIdOf(layout, 4)).toBeUndefined()
    expect(afterIdOf(layout, 0)).toBeUndefined()
  })
})

describe('sliceRows', () => {
  const rows = [1, 2, 3, 4, 5]

  it('returns the 1-based page window', () => {
    expect(sliceRows(rows, 1, 2)).toEqual([1, 2])
    expect(sliceRows(rows, 3, 2)).toEqual([5])
  })

  it('returns nothing past the end', () => {
    expect(sliceRows(rows, 4, 2)).toEqual([])
  })
})

describe('untilIdOf', () => {
  const layout = { boundaries: [10, 20], hasTail: true }

  it('closes page n at its own boundary', () => {
    expect(untilIdOf(layout, 1)).toBe(10)
    expect(untilIdOf(layout, 2)).toBe(20)
  })

  it('leaves the last page open-ended', () => {
    expect(untilIdOf(layout, 3)).toBeNull()
  })
})
