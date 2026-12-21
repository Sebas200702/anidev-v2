import { describe, expect, it } from 'vitest'
import { cutBorders, nearestRatio } from '@lib/scene-fingerprint/cut-borders'

/** RGB24 frame: `fill(x, y)` returns the gray level of each pixel. */
const frame = (
  w: number,
  h: number,
  fill: (x: number, y: number) => number
): Uint8Array => {
  const d = new Uint8Array(w * h * 3)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      d.fill(fill(x, y), (y * w + x) * 3, (y * w + x) * 3 + 3)
  return d
}
const content = 200

/** Bars (rows < 30 or >= 210) where only the first `bright` columns are lit. */
const barPixel = (x: number, y: number, bright: number): number => {
  if (y >= 30 && y < 210) return content
  return x < bright ? content : 0
}

describe('cutBorders', () => {
  it('keeps a frame without black bars whole', () => {
    expect(
      cutBorders(
        frame(320, 180, () => content),
        320,
        180
      )
    ).toEqual({
      left: 0,
      top: 0,
      width: 320,
      height: 180,
    })
  })

  it('removes letterbox bars (16:9 content inside a 4:3 frame)', () => {
    const f = frame(320, 240, (_x, y) => (y < 30 || y >= 210 ? 0 : content))
    expect(cutBorders(f, 320, 240)).toEqual({
      left: 0,
      top: 30,
      width: 320,
      height: 180,
    })
  })

  it('removes pillarbox bars (4:3 content inside a 16:9 frame)', () => {
    const f = frame(320, 180, (x) => (x < 40 || x >= 280 ? 0 : content))
    expect(cutBorders(f, 320, 180)).toEqual({
      left: 40,
      top: 0,
      width: 240,
      height: 180,
    })
  })

  it('treats gray <= 10 as dark and 11 as content', () => {
    const bars = (v: number) =>
      frame(320, 240, (_x, y) => (y < 30 || y >= 210 ? v : content))
    expect(cutBorders(bars(10), 320, 240).top).toBe(30)
    expect(cutBorders(bars(11), 320, 240).top).toBe(0)
  })

  it('counts a row as dark when more than 95 % of its pixels are dark', () => {
    // 16 bright pixels of 320 = 5 % -> not > 95 % dark, so the row is content
    const f = frame(320, 240, (x, y) => barPixel(x, y, 16))
    expect(cutBorders(f, 320, 240).top).toBe(0)
    // 15 bright pixels = 4.7 % -> still a bar
    const g = frame(320, 240, (x, y) => barPixel(x, y, 15))
    expect(cutBorders(g, 320, 240).top).toBe(30)
  })

  it('snaps a cropped box to the nearest 4:3 / 16:9 / 21:9 ratio', () => {
    // content 380x200 (1.9) with bars on top and bottom -> 16:9 (356x200)
    const f = frame(380, 240, (_x, y) => (y < 20 || y >= 220 ? 0 : content))
    expect(cutBorders(f, 380, 240)).toEqual({
      left: 12,
      top: 20,
      width: 356,
      height: 200,
    })
  })

  it('does not snap a box already within 0.05 of a standard ratio', () => {
    // 324x180 = 1.80 is within 0.05 of 16:9 (1.778)
    const f = frame(324, 240, (_x, y) => (y < 30 || y >= 210 ? 0 : content))
    expect(cutBorders(f, 324, 240)).toEqual({
      left: 0,
      top: 30,
      width: 324,
      height: 180,
    })
  })

  it('returns the whole frame when it is entirely dark', () => {
    expect(
      cutBorders(
        frame(64, 36, () => 0),
        64,
        36
      )
    ).toEqual({
      left: 0,
      top: 0,
      width: 64,
      height: 36,
    })
  })
})

describe('nearestRatio', () => {
  it('returns the ratio itself when no standard ratio is given', () => {
    expect(nearestRatio(1.5, [])).toBe(1.5)
  })

  it('picks the closest standard ratio', () => {
    expect(nearestRatio(1.8)).toBe(16 / 9)
  })
})
