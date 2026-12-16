/**
 * Unit tests for the crop-margin strength and night-filter intensity.
 *
 * @module domains/player/__tests__/utils/manga-visual-strength
 */
import {
  DEFAULT_VISUAL,
  buildCropScale,
  buildVisualFilter,
  parseVisual,
} from '@player/utils/manga-visual'
import { describe, expect, it } from 'vitest'

describe('buildCropScale', () => {
  it('is 1 while margins are not cropped', () => {
    expect(buildCropScale(DEFAULT_VISUAL)).toBe(1)
  })

  it('grows with the strength', () => {
    const scale = (cropStrength: 'soft' | 'auto' | 'strong') =>
      buildCropScale({ ...DEFAULT_VISUAL, cropMargins: true, cropStrength })
    expect(scale('soft')).toBeLessThan(scale('auto'))
    expect(scale('auto')).toBeLessThan(scale('strong'))
    expect(scale('auto')).toBe(1.08)
  })
})

describe('night intensity', () => {
  it('defaults to the previous fixed tint', () => {
    expect(DEFAULT_VISUAL.nightIntensity).toBe(45)
    expect(DEFAULT_VISUAL.cropStrength).toBe('auto')
  })

  it('scales the sepia of the filter', () => {
    const css = buildVisualFilter({
      ...DEFAULT_VISUAL,
      nightFilter: true,
      nightIntensity: 80,
    })
    expect(css).toBe('sepia(0.8) saturate(0.9)')
  })

  it('clamps and validates the stored values', () => {
    const parsed = parseVisual(
      JSON.stringify({ nightIntensity: 500, cropStrength: 'huge' })
    )
    expect(parsed.nightIntensity).toBe(100)
    expect(parsed.cropStrength).toBe('auto')
    expect(
      parseVisual(JSON.stringify({ nightIntensity: 3 })).nightIntensity
    ).toBe(10)
    expect(
      parseVisual(JSON.stringify({ cropStrength: 'strong' })).cropStrength
    ).toBe('strong')
  })
})
