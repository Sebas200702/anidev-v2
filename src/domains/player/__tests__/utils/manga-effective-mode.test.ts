/**
 * Effective reading mode: double page collapses on narrow portrait screens.
 *
 * @module domains/player/__tests__/utils/manga-effective-mode
 */
import {
  isNarrowPortrait,
  resolveEffectiveMode,
} from '@player/utils/manga-view'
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
