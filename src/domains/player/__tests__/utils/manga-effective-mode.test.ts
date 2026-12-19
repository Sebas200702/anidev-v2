/**
 * Effective reading mode: double page collapses on narrow portrait screens.
 *
 * @module domains/player/__tests__/utils/manga-effective-mode
 */
import {
  isNarrowPortrait,
  resolveEffectiveFit,
  resolveEffectiveMode,
} from '@player/utils/manga-view'
import { fitScale } from '@player/utils/manga-zoom'
import { describe, expect, it } from 'vitest'

const phone = { width: 390, height: 844 }

describe('resolveEffectiveMode', () => {
  it('renders double as single on a narrow portrait viewport', () => {
    expect(resolveEffectiveMode('double', phone)).toBe('single')
  })

  it('keeps double on a phone in landscape', () => {
    expect(resolveEffectiveMode('double', { width: 844, height: 390 })).toBe(
      'double'
    )
  })

  it('keeps double on wide viewports, portrait tablet included', () => {
    expect(resolveEffectiveMode('double', { width: 1280, height: 800 })).toBe(
      'double'
    )
    expect(resolveEffectiveMode('double', { width: 768, height: 1024 })).toBe(
      'double'
    )
  })

  it.each(['single', 'vertical', 'horizontal'] as const)(
    'leaves %s untouched',
    (mode) => {
      expect(resolveEffectiveMode(mode, phone)).toBe(mode)
    }
  )
})

describe('isNarrowPortrait', () => {
  it('needs width under 640 and height over width', () => {
    expect(isNarrowPortrait({ width: 639, height: 640 })).toBe(true)
    expect(isNarrowPortrait({ width: 640, height: 900 })).toBe(false)
    expect(isNarrowPortrait({ width: 500, height: 500 })).toBe(false)
  })
})

describe('resolveEffectiveFit', () => {
  const spread = { width: 1400, height: 1000 }

  it('turns fit height into contain on a narrow portrait screen', () => {
    expect(resolveEffectiveFit('height', true)).toBe('contain')
    // 390x844 viewport: the spread shrinks to the viewport width.
    expect(fitScale('contain', phone, spread)).toBeCloseTo(390 / 1400)
  })

  it('keeps a tall page exactly as fit height when it fits the width', () => {
    const tall = { width: 400, height: 1000 }
    expect(fitScale('contain', phone, tall)).toBe(
      fitScale('height', phone, tall)
    )
  })

  it('keeps fit height on wide screens', () => {
    const wide = { width: 1280, height: 800 }
    expect(resolveEffectiveFit('height', false)).toBe('height')
    expect(fitScale(resolveEffectiveFit('height', false), wide, spread)).toBe(
      0.8
    )
  })

  it('leaves width and original untouched on narrow screens', () => {
    expect(resolveEffectiveFit('width', true)).toBe('width')
    expect(resolveEffectiveFit('original', true)).toBe('original')
  })
})
