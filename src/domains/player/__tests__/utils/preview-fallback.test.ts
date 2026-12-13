/**
 * Unit tests for the fallback preview window.
 *
 * @module domains/player/__tests__/utils/preview-fallback
 */
import { getFallbackStart } from '@player/services/preview'
import { describe, expect, it } from 'vitest'

describe('getFallbackStart', () => {
  it('starts at 30% of a normal track', () => {
    expect(getFallbackStart(200)).toBe(60)
  })

  it('starts at 0 for tracks under 40 s', () => {
    expect(getFallbackStart(39)).toBe(0)
  })

  it('keeps the whole 30 s window inside the track', () => {
    expect(getFallbackStart(50)).toBe(15)
    expect(getFallbackStart(40)).toBe(10)
  })

  it('starts at 0 when the duration is unknown', () => {
    expect(getFallbackStart(Number.NaN)).toBe(0)
    expect(getFallbackStart(Number.POSITIVE_INFINITY)).toBe(0)
  })
})
