/**
 * Unit tests for the gapless scheduling rules.
 *
 * @module domains/player/__tests__/utils/gapless
 */
import {
  GAPLESS_LEAD_MS,
  getGaplessDelayMs,
  shouldPrepareGapless,
} from '@player/utils/gapless'
import { describe, expect, it } from 'vitest'

describe('shouldPrepareGapless', () => {
  it('prepares in the last 10 s only', () => {
    expect(shouldPrepareGapless(80, 100)).toBe(false)
    expect(shouldPrepareGapless(90, 100)).toBe(true)
  })

  it('never prepares without a duration', () => {
    expect(shouldPrepareGapless(5, Number.NaN)).toBe(false)
    expect(shouldPrepareGapless(5, 0)).toBe(false)
  })
})

describe('getGaplessDelayMs', () => {
  it('starts the second engine a lead before the end', () => {
    expect(getGaplessDelayMs(98, 100, 1)).toBe(2000 - GAPLESS_LEAD_MS)
  })

  it('scales with the playback rate', () => {
    expect(getGaplessDelayMs(98, 100, 2)).toBe(1000 - GAPLESS_LEAD_MS)
  })

  it('starts at once when the end is closer than the lead', () => {
    expect(getGaplessDelayMs(99.99, 100, 1)).toBe(0)
  })

  it('has no schedule without a duration', () => {
    expect(getGaplessDelayMs(5, Number.NaN, 1)).toBeUndefined()
  })
})
