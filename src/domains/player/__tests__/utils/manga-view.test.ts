/**
 * Unit tests for the reader's display and input helpers.
 *
 * @module domains/player/__tests__/utils/manga-view
 */
import {
  formatMetaLine,
  formatPageCounter,
  getHeroDirection,
  resolveNavKey,
  resolveTapZone,
} from '@player/utils/manga-view'
import { describe, expect, it } from 'vitest'

describe('formatPageCounter', () => {
  it('pads the page and the total to three digits, one-based', () => {
    expect(formatPageCounter([11], 48)).toBe('012 / 048')
  })

  it('shows a spread as a range', () => {
    expect(formatPageCounter([11, 12], 48)).toBe('012–013 / 048')
  })

  it('reads 000 / 000 with no pages', () => {
    expect(formatPageCounter([], 0)).toBe('000 / 000')
  })
})

describe('formatMetaLine', () => {
  it('joins chapter, language and direction in upper case', () => {
    expect(
      formatMetaLine({ chapter: 118, language: 'es', direction: 'rtl' })
    ).toBe('CAP. 118 · ES · RTL')
  })

  it('adds the mode label when it is not single', () => {
    expect(
      formatMetaLine({
        chapter: 118,
        language: 'es',
        direction: 'ltr',
        mode: 'double',
      })
    ).toBe('CAP. 118 · ES · LTR · DOBLE')
  })

  it('writes decimals and VERT for the vertical direction', () => {
    expect(
      formatMetaLine({ chapter: 10.5, language: 'en', direction: 'vertical' })
    ).toBe('CAP. 10.5 · EN · VERT')
  })
})

describe('getHeroDirection', () => {
  it('points the hero button left for RTL and right otherwise', () => {
    expect(getHeroDirection('rtl')).toBe('left')
    expect(getHeroDirection('ltr')).toBe('right')
    expect(getHeroDirection('vertical')).toBe('down')
  })
})

describe('resolveTapZone', () => {
  it('uses 30/40/30 zones and flips them for RTL', () => {
    expect(resolveTapZone(10, 100, 'ltr')).toBe('previous')
    expect(resolveTapZone(50, 100, 'ltr')).toBe('menu')
    expect(resolveTapZone(90, 100, 'ltr')).toBe('next')
    expect(resolveTapZone(10, 100, 'rtl')).toBe('next')
    expect(resolveTapZone(90, 100, 'rtl')).toBe('previous')
  })

  it('has only a centre toggle in vertical', () => {
    expect(resolveTapZone(10, 100, 'vertical')).toBe('menu')
  })
})

describe('resolveNavKey', () => {
  it('maps arrows by direction', () => {
    expect(resolveNavKey('ArrowLeft', false, 'rtl')).toBe('next')
    expect(resolveNavKey('ArrowRight', false, 'rtl')).toBe('previous')
    expect(resolveNavKey('ArrowLeft', false, 'ltr')).toBe('previous')
  })

  it('maps space, shift+space and unrelated keys', () => {
    expect(resolveNavKey(' ', false, 'ltr')).toBe('next')
    expect(resolveNavKey(' ', true, 'ltr')).toBe('previous')
    expect(resolveNavKey('x', false, 'ltr')).toBeNull()
  })
})
