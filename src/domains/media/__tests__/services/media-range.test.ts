/**
 * Byte-range helpers of the raw media proxy.
 *
 * @module domains/media/__tests__/services/media-range
 */
import {
  MEDIA_RANGE_BUDGET_BYTES as BUDGET,
  clampRange,
  isStreamStart,
} from '@media/services/media-fetch/range'
import { describe, expect, it } from 'vitest'

describe('clampRange', () => {
  it('bounds an open-ended range to the budget', () => {
    expect(clampRange('bytes=0-')).toBe(`bytes=0-${BUDGET - 1}`)
    expect(clampRange('bytes=1000-')).toBe(`bytes=1000-${1000 + BUDGET - 1}`)
  })

  it('bounds an oversized explicit range and a huge suffix', () => {
    expect(clampRange('bytes=0-99999999')).toBe(`bytes=0-${BUDGET - 1}`)
    expect(clampRange('bytes=-99999999')).toBe(`bytes=-${BUDGET}`)
  })

  it('leaves small and multi ranges untouched', () => {
    expect(clampRange('bytes=0-99')).toBe('bytes=0-99')
    expect(clampRange('bytes=-500')).toBe('bytes=-500')
    expect(clampRange('bytes=0-9,20-29')).toBe('bytes=0-9,20-29')
    expect(clampRange(`bytes=0-${BUDGET - 1}`)).toBe(`bytes=0-${BUDGET - 1}`)
  })
})

describe('isStreamStart', () => {
  it('is true without a range or from byte 0', () => {
    expect(isStreamStart(undefined)).toBe(true)
    expect(isStreamStart(null)).toBe(true)
    expect(isStreamStart('bytes=0-')).toBe(true)
    expect(isStreamStart('bytes=0-99')).toBe(true)
  })

  it('is false for follow-up chunks and seeks', () => {
    expect(isStreamStart('bytes=8388608-')).toBe(false)
    expect(isStreamStart('bytes=-500')).toBe(false)
  })
})
