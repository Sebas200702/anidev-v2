/**
 * Unit tests for the preview window start.
 *
 * @module domains/player/__tests__/utils/preview-window
 */
import { computePreviewStart } from '@player/utils/preview-window'
import { describe, expect, it } from 'vitest'

describe('computePreviewStart', () => {
  it('starts at 30% of a track longer than 40 s', () => {
    expect(computePreviewStart(200)).toBe(60)
    expect(computePreviewStart(41)).toBe(12)
  })

  it('starts at 0 for tracks of 40 s or less', () => {
    expect(computePreviewStart(40)).toBe(0)
    expect(computePreviewStart(12)).toBe(0)
  })

  it('floors the offset', () => {
    expect(computePreviewStart(211)).toBe(63)
  })

  it('starts at 0 when the duration is unknown', () => {
    expect(computePreviewStart(null)).toBe(0)
    expect(computePreviewStart(undefined)).toBe(0)
    expect(computePreviewStart(Number.NaN)).toBe(0)
    expect(computePreviewStart(Number.POSITIVE_INFINITY)).toBe(0)
    expect(computePreviewStart(-5)).toBe(0)
  })
})
