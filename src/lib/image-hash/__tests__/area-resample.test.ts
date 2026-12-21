/**
 * Area-average resample used by the native-size capture mode of the lab.
 *
 * @module lib/image-hash/__tests__/area-resample
 */
import { describe, expect, it } from 'vitest'
import { resampleRgbaArea } from '@lib/image-hash/browser/area-resample'

const rgba = (w: number, h: number, px: (x: number, y: number) => number[]) => {
  const out = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) out.set(px(x, y), (y * w + x) * 4)
  return out
}

describe('resampleRgbaArea', () => {
  it('averages 2x2 blocks exactly', () => {
    const src = rgba(4, 2, (x) =>
      x < 2 ? [0, 0, 0, 255] : [200, 100, 50, 255]
    )
    const out = resampleRgbaArea(src, 4, 2, 2, 1)
    expect(Array.from(out)).toEqual([0, 0, 0, 255, 200, 100, 50, 255])
    const mixed = rgba(2, 2, (x, y) => [x * 100 + y * 100, 0, 0, 255])
    expect(resampleRgbaArea(mixed, 2, 2, 1, 1)[0]).toBe(100)
  })

  it('keeps a flat colour flat at a fractional ratio', () => {
    const src = rgba(7, 5, () => [90, 120, 30, 255])
    const out = resampleRgbaArea(src, 7, 5, 3, 2)
    expect(out).toHaveLength(3 * 2 * 4)
    for (let i = 0; i < out.length; i += 4)
      expect(Array.from(out.slice(i, i + 4))).toEqual([90, 120, 30, 255])
  })

  it('is the identity at equal size and forces alpha to 255', () => {
    const src = rgba(3, 3, (x, y) => [x * 10, y * 10, 5, 7])
    const out = resampleRgbaArea(src, 3, 3, 3, 3)
    expect(out[4]).toBe(10)
    expect(out[3]).toBe(255)
  })
})
