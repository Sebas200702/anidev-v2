/**
 * Low-information rule (S15): ≥ 85 % of the 32x32 gray within ±8 of the median.
 *
 * @module lib/image-hash/__tests__/low-information
 */
import { describe, expect, it } from 'vitest'
import { isLowInformation } from '@lib/image-hash/browser/low-information'

const plane = (fn: (i: number) => number) =>
  Uint8Array.from({ length: 1024 }, (_, i) => fn(i))

describe('isLowInformation', () => {
  it('flags a flat frame', () => {
    expect(isLowInformation(plane(() => 20))).toBe(true)
  })

  it('flags noise within ±8 of the median', () => {
    expect(isLowInformation(plane((i) => 100 + (i % 17) - 8))).toBe(true)
  })

  it('keeps a frame with real contrast', () => {
    expect(isLowInformation(plane((i) => (i % 2 ? 30 : 220)))).toBe(false)
  })

  it('flags at exactly 85 % near the median and not below', () => {
    // 871 of 1024 = 85.06 % near; 870 (84.96 %) is below.
    const at = plane((i) => (i < 871 ? 100 : 255))
    const below = plane((i) => (i < 870 ? 100 : 255))
    expect(isLowInformation(at)).toBe(true)
    expect(isLowInformation(below)).toBe(false)
  })

  it('treats an empty plane as low information', () => {
    expect(isLowInformation(new Uint8Array(0))).toBe(true)
  })
})
