import { describe, expect, it } from 'vitest'
import {
  centerCropBox,
  letterboxCanvas,
  scaledSize,
  subtitleBand,
  subtitleSegments,
} from '@lib/scene-fingerprint/degrade-geometry'

describe('centerCropBox', () => {
  it('keeps 90 % of each side, centered', () => {
    expect(centerCropBox(1000, 500, 0.9)).toEqual({
      left: 50,
      top: 25,
      width: 900,
      height: 450,
    })
  })

  it('never returns an empty or out-of-frame box', () => {
    const b = centerCropBox(3, 3, 0.1)
    expect(b.width).toBeGreaterThanOrEqual(1)
    expect(b.left + b.width).toBeLessThanOrEqual(3)
  })
})

describe('scaledSize', () => {
  it('halves both sides and rounds, minimum 1', () => {
    expect(scaledSize(641, 361, 0.5)).toEqual({ width: 321, height: 181 })
    expect(scaledSize(1, 1, 0.5)).toEqual({ width: 1, height: 1 })
  })
})

describe('letterboxCanvas', () => {
  it('pads a 16:9 frame to a 4:3 canvas with bars on top and bottom', () => {
    const c = letterboxCanvas(640, 360, 4 / 3)
    expect(c).toEqual({ width: 640, height: 480, left: 0, top: 60 })
  })

  it('pads a narrower frame with side bars and never shrinks the frame', () => {
    const c = letterboxCanvas(400, 400, 4 / 3)
    expect(c.width).toBe(533)
    expect(c.height).toBe(400)
    expect(c.left).toBe(66)
    expect(c.top).toBe(0)
  })
})

describe('subtitleBand', () => {
  it('is the bottom 12 % of the frame', () => {
    expect(subtitleBand(640, 360)).toEqual({ top: 317, height: 43 })
  })
})

describe('subtitleSegments', () => {
  it('stays inside the band and the frame', () => {
    const band = subtitleBand(640, 360)
    const segs = subtitleSegments(640, 360)
    expect(segs.length).toBeGreaterThan(2)
    for (const s of segs) {
      expect(s.top).toBeGreaterThanOrEqual(band.top)
      expect(s.top + s.height).toBeLessThanOrEqual(360)
      expect(s.left).toBeGreaterThanOrEqual(0)
      expect(s.left + s.width).toBeLessThanOrEqual(640)
    }
  })

  it('is deterministic and does not overlap segments', () => {
    const a = subtitleSegments(640, 360)
    expect(subtitleSegments(640, 360)).toEqual(a)
    for (let i = 1; i < a.length; i++)
      expect(a[i].left).toBeGreaterThanOrEqual(a[i - 1].left + a[i - 1].width)
  })
})
