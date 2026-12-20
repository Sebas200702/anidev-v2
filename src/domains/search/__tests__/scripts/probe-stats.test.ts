/**
 * Pixel statistics of the scene probe comparison (S28 T41).
 *
 * @module domains/search/__tests__/scripts/probe-stats
 */
import { describe, expect, it } from 'vitest'
import {
  levelsHint,
  luma,
  pixelStats,
} from '../../../../../scripts/scene-index/probe-stats'

const rgbFrom = (values: number[]) =>
  Uint8Array.from(values.flatMap((v) => [v, v, v]))
const ramp = Array.from({ length: 256 }, (_, i) => i)

describe('luma', () => {
  it('weights channels with BT.601 and keeps grey as is', () => {
    expect(luma(Uint8Array.from([100, 100, 100]))[0]).toBeCloseTo(100, 6)
    expect(luma(Uint8Array.from([255, 0, 0]))[0]).toBeCloseTo(76.245, 3)
  })
})

describe('pixelStats', () => {
  it('reports no difference for identical frames', () => {
    const s = pixelStats(rgbFrom(ramp), rgbFrom(ramp))
    expect(s.meanLumaDiff).toBeCloseTo(0, 6)
    expect(s.stdRatio).toBeCloseTo(1, 6)
    expect(s.mae).toBeCloseTo(0, 6)
    expect(s.gain).toBeCloseTo(1, 6)
    expect(s.offset).toBeCloseTo(0, 6)
    expect(levelsHint(s.gain, s.offset)).toBe('levels match')
  })

  it('measures a constant brightness shift', () => {
    const base = ramp.map((v) => Math.min(v, 200))
    const s = pixelStats(rgbFrom(base.map((v) => v + 10)), rgbFrom(base))
    expect(s.meanLumaDiff).toBeCloseTo(10, 6)
    expect(s.mae).toBeCloseTo(10, 6)
    expect(s.stdRatio).toBeCloseTo(1, 6)
  })

  it('detects limited range shown as full range', () => {
    const limited = ramp.map((v) => 16 + (v * 219) / 255)
    const s = pixelStats(rgbFrom(limited), rgbFrom(ramp))
    expect(s.gain).toBeCloseTo(219 / 255, 2)
    expect(s.offset).toBeCloseTo(16, 0)
    expect(s.stdRatio).toBeCloseTo(219 / 255, 2)
    expect(levelsHint(s.gain, s.offset)).toMatch(/limited/)
  })

  it('detects the reverse: full range stretched from limited', () => {
    const limited = ramp.map((v) => 16 + (v * 219) / 255)
    const s = pixelStats(rgbFrom(ramp), rgbFrom(limited))
    expect(levelsHint(s.gain, s.offset)).toMatch(/expanded/)
  })

  it('fits a gamma below 1 for a brighter frame', () => {
    const dark = ramp.map((v) => v)
    const bright = ramp.map((v) => 255 * (v / 255) ** 0.7)
    const s = pixelStats(rgbFrom(bright), rgbFrom(dark))
    expect(s.gamma).toBeLessThan(1)
    expect(s.gamma).toBeGreaterThan(0.6)
  })

  it('survives a flat reference frame', () => {
    const s = pixelStats(rgbFrom([50, 60]), rgbFrom([40, 40]))
    expect(Number.isFinite(s.gain)).toBe(true)
    expect(Number.isFinite(s.stdRatio)).toBe(true)
  })
})
