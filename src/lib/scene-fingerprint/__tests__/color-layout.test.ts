import { describe, expect, it } from 'vitest'
import { colorLayout } from '@lib/scene-fingerprint/color-layout'
import {
  blocksFrame,
  gradientFrame,
  H,
  REFERENCE,
  solidFrame,
  W,
} from './support/frames'

describe('colorLayout', () => {
  it('matches the original trace.moe-id vector on a gradient frame', () => {
    expect(colorLayout(gradientFrame(), W, H)).toEqual(REFERENCE.gradient)
  })

  it('matches the original trace.moe-id vector on a block frame', () => {
    expect(colorLayout(blocksFrame(), W, H)).toEqual(REFERENCE.blocks)
  })

  it('returns 21 Y + 6 Cb + 6 Cr coefficients', () => {
    expect(colorLayout(blocksFrame(), W, H)).toHaveLength(33)
  })

  it('matches the original on a solid black frame', () => {
    // From trace.moe-id test/fixtures/reference_results.json (solid_black).
    const v = colorLayout(solidFrame([0, 0, 0]), W, H)
    expect(v[0]).toBe(2)
    expect(v.slice(1, 21).every((c) => c === 16)).toBe(true)
    expect(v[21]).toBe(32)
    expect(v[27]).toBe(32)
  })

  it('rejects a buffer that is not width x height x 3', () => {
    expect(() => colorLayout(new Uint8Array(10), W, H)).toThrow(/RGB24/)
  })
})
