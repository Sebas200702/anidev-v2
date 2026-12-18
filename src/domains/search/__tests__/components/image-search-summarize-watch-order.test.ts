/**
 * Summarized watch order of the image-search result page (S26).
 *
 * @module domains/search/__tests__/components/image-search-summarize-watch-order
 */
import { summarizeWatchOrder } from '@search/components/image-search-page/summarize-watch-order'
import { imageSearchManyEntriesFranchise } from '@search/fixtures'
import { describe, expect, it } from 'vitest'

const entry = (malId: number, type: string | null) => ({
  malId,
  title: `Entry ${malId}`,
  type,
  year: 2020,
  season: null,
  episodes: 1,
  probable: false,
})

describe('summarizeWatchOrder', () => {
  it('keeps TV entries as rows and collapses the rest', () => {
    const summary = summarizeWatchOrder(
      imageSearchManyEntriesFranchise.watchOrder
    )
    expect(summary.main.every((e) => e.type === 'TV')).toBe(true)
    expect(summary.extras.length).toBe(11)
    expect(summary.extrasLabel).toBe('+11 movies & OVAs')
  })

  it('labels movie-only extras as movies, singular for one', () => {
    expect(
      summarizeWatchOrder([entry(1, 'TV'), entry(2, 'Movie')]).extrasLabel
    ).toBe('+1 movie')
    expect(
      summarizeWatchOrder([
        entry(1, 'TV'),
        entry(2, 'Movie'),
        entry(3, 'Movie'),
      ]).extrasLabel
    ).toBe('+2 movies')
  })

  it('has no extras label when everything is TV', () => {
    const summary = summarizeWatchOrder([entry(1, 'TV'), entry(2, 'TV')])
    expect(summary.extras).toEqual([])
    expect(summary.extrasLabel).toBeNull()
  })

  it('shows every entry as a row when there is no TV entry', () => {
    const summary = summarizeWatchOrder([entry(1, 'Movie'), entry(2, 'OVA')])
    expect(summary.main.length).toBe(2)
    expect(summary.extras).toEqual([])
  })
})
