import { describe, expect, it } from 'vitest'
import { colorLayout } from '@lib/scene-fingerprint/color-layout'
import {
  colorLayoutFlatness,
  isFlatFrame,
} from '@lib/scene-fingerprint/flat-frame'
import { blocksFrame, gradientFrame, H, solidFrame, W } from './support/frames'

const cl = (f: Uint8Array) => colorLayout(f, W, H)

describe('colorLayoutFlatness', () => {
  it('is 0 for solid frames of any color (black, white, grey)', () => {
    for (const rgb of [
      [0, 0, 0],
      [255, 255, 255],
      [90, 90, 90],
    ] as [number, number, number][])
      expect(colorLayoutFlatness(cl(solidFrame(rgb)))).toBe(0)
  })

  it('ignores the DC coefficients (index 0, 21, 27)', () => {
    const v = Array.from({ length: 33 }, () => 16)
    v[0] = 40
    v[21] = 50
    v[27] = 1
    expect(colorLayoutFlatness(v)).toBe(0)
  })

  it('sums the absolute AC deviation from the neutral value 16', () => {
    const v = Array.from({ length: 33 }, () => 16)
    v[1] = 20
    v[22] = 13
    expect(colorLayoutFlatness(v)).toBe(7)
  })

  it('is large for frames with structure', () => {
    expect(colorLayoutFlatness(cl(blocksFrame()))).toBeGreaterThan(20)
    expect(colorLayoutFlatness(cl(gradientFrame()))).toBeGreaterThan(20)
  })

  it('throws on a descriptor that is not 33 values', () => {
    expect(() => colorLayoutFlatness([1, 2, 3])).toThrow()
  })
})

describe('isFlatFrame', () => {
  it('flags a frame at or under the limit, not above it', () => {
    const v = Array.from({ length: 33 }, () => 16)
    v[1] = 18
    expect(isFlatFrame(v, 2)).toBe(true)
    expect(isFlatFrame(v, 1)).toBe(false)
  })
})
