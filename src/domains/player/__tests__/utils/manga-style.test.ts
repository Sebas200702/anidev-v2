/**
 * Unit tests for page animations and visual settings.
 *
 * @module domains/player/__tests__/utils/manga-style
 */
import {
  composeMotionTransform,
  getPageMotion,
  resolveAnimation,
} from '@player/utils/manga-animation'
import {
  DEFAULT_VISUAL,
  buildVisualFilter,
  parseVisual,
} from '@player/utils/manga-visual'
import { describe, expect, it } from 'vitest'

describe('resolveAnimation', () => {
  it('uses the preference unless motion is reduced', () => {
    expect(resolveAnimation('curl', false)).toBe('curl')
    expect(resolveAnimation('curl', true)).toBe('none')
  })
})

describe('getPageMotion', () => {
  it('has no transition for none', () => {
    expect(getPageMotion('none', 'next', 'rtl').durationMs).toBe(0)
  })

  it('slides in from the side the reading direction comes from', () => {
    expect(getPageMotion('slide', 'next', 'rtl').enterFrom).toBe(
      'translateX(-40%)'
    )
    expect(getPageMotion('slide', 'next', 'ltr').enterFrom).toBe(
      'translateX(40%)'
    )
  })

  it('fades and curls', () => {
    expect(getPageMotion('fade', 'next', 'ltr').enterFromOpacity).toBe(0)
    expect(getPageMotion('curl', 'next', 'ltr').enterFrom).toContain('rotateY')
  })
})

describe('composeMotionTransform', () => {
  const base = 'translate(-50%, -50%) translate(0px, 0px) scale(1)'

  it('keeps the page centred while it enters', () => {
    expect(composeMotionTransform(base, 'translateX(40%)')).toBe(
      `${base} translateX(40%)`
    )
    expect(
      composeMotionTransform(base, 'perspective(1200px) rotateY(70deg)')
    ).toBe(`${base} perspective(1200px) rotateY(70deg)`)
  })

  it('is the base transform when there is nothing to add', () => {
    expect(composeMotionTransform(base, 'none')).toBe(base)
  })
})

describe('buildVisualFilter', () => {
  it('is none for the defaults', () => {
    expect(buildVisualFilter(DEFAULT_VISUAL)).toBe('none')
  })

  it('combines brightness and the night filter', () => {
    const css = buildVisualFilter({
      ...DEFAULT_VISUAL,
      brightness: 80,
      nightFilter: true,
    })
    expect(css).toBe('brightness(0.8) sepia(0.45) saturate(0.9)')
  })
})

describe('parseVisual', () => {
  it('falls back to the defaults on bad data', () => {
    expect(parseVisual('not json')).toEqual(DEFAULT_VISUAL)
    expect(parseVisual(null)).toEqual(DEFAULT_VISUAL)
  })

  it('clamps ranges and drops unknown values', () => {
    const raw = JSON.stringify({
      brightness: 999,
      background: 'pink',
      cropMargins: true,
    })
    expect(parseVisual(raw)).toEqual({
      ...DEFAULT_VISUAL,
      brightness: 120,
      cropMargins: true,
    })
  })
})
