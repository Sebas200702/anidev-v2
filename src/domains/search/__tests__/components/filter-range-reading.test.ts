/**
 * Unit tests for the score slider reading.
 *
 * @module domains/search/__tests__/components/filter-range-reading
 */
import { describe, expect, it } from 'vitest'
import { formatRangeReading } from '@search/components/search-filters/range-reading'

describe('formatRangeReading', () => {
  it('reads 0 as any score and the rest as a minimum', () => {
    expect(formatRangeReading(0)).toBe('Any score')
    expect(formatRangeReading(8.5)).toBe('8.5 and up')
  })
})
