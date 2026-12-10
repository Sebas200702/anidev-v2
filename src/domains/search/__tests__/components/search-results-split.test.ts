/**
 * Unit tests for {@link splitResults}, the row grids and
 * {@link formatTabCount}.
 *
 * @module domains/search/__tests__/components/search-results-split
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@search/mappers/search-result-row', () => ({
  mapSearchResultRows: ({ type }: { type: string }) => [{ id: type }],
}))

const { splitResults } = await import('@search/components/search-results/split')
const { ROW_GRIDS, POSTER_GRID } = await import(
  '@search/components/search-results/constants'
)
const { formatTabCount } = await import(
  '@search/components/search-tabs/helpers'
)

const result = (type: string) => ({ type, list: [{ id: 1 }] }) as never

describe('splitResults', () => {
  it('keeps anime and character cards', () => {
    expect(splitResults(result('anime'))).toMatchObject({
      anime: [{ id: 1 }],
      rows: [],
      layout: 'list',
    })
    expect(splitResults(result('characters'))).toMatchObject({
      characters: [{ id: 1 }],
      anime: [],
    })
  })

  it.each([
    ['manga', 'books'],
    ['music', 'songs'],
    ['artists', 'people'],
    ['staff', 'people'],
    ['studios', 'list'],
    ['magazines', 'list'],
  ])('draws %s as %s rows', (type, layout) => {
    expect(splitResults(result(type))).toMatchObject({
      rows: [{ id: type }],
      layout,
    })
  })

  it('has a grid per row layout', () => {
    expect(ROW_GRIDS.books).toBe(POSTER_GRID)
    expect(Object.keys(ROW_GRIDS)).toHaveLength(4)
  })
})

describe('formatTabCount', () => {
  it.each([
    [950, '950'],
    [1234, '1.2K'],
    [29_400, '29K'],
    [1_340_000, '1.3M'],
  ])('%i → %s', (count, label) => {
    expect(formatTabCount(count)).toBe(label)
  })
})
