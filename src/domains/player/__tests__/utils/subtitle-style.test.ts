/**
 * Unit tests for the subtitle style: CSS mapping and stored validation (E11).
 *
 * @module domains/player/__tests__/utils
 */
import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS } from '@player/constants'
import { sanitizePrefs } from '@player/services/persistence'
import {
  DEFAULT_SUBTITLE_STYLE,
  styleToCss,
} from '@player/utils/subtitle-style'

describe('styleToCss', () => {
  it('maps the default style to tokens and no hex colours', () => {
    const css = styleToCss(DEFAULT_SUBTITLE_STYLE)
    expect(css.color).toBe('var(--color-neutral-50)')
    expect(css.backgroundColor).toBe('rgb(0 0 0 / 0.6)')
    expect(css.fontFamily).toBe('var(--font-body)')
    expect(JSON.stringify(css)).not.toMatch(/#[0-9a-f]{3,8}/i)
  })

  it('scales the size and raises the box with the position', () => {
    const low = styleToCss({
      ...DEFAULT_SUBTITLE_STYLE,
      size: 100,
      position: 0,
    })
    const high = styleToCss({
      ...DEFAULT_SUBTITLE_STYLE,
      size: 200,
      position: 100,
    })
    expect(low.fontSize).toContain('2.2cqw')
    expect(high.fontSize).toContain('4.4cqw')
    expect(Number.parseFloat(high.bottom)).toBeGreaterThan(
      Number.parseFloat(low.bottom)
    )
  })

  it('turns the edge off, or draws it in em so it scales with the font', () => {
    const none = styleToCss({ ...DEFAULT_SUBTITLE_STYLE, outline: 'none' })
    const thick = styleToCss({ ...DEFAULT_SUBTITLE_STYLE, outline: 'thick' })
    expect(none.textShadow).toBe('none')
    expect(none.strokeWidth).toBe('0')
    expect(thick.strokeWidth).toBe('0.2em')
    expect(thick.textShadow).toContain('0.1em 0.1em 0 rgb(0 0 0)')
    expect(
      thick.textShadow.split('),').length + thick.textShadow.split(', ').length
    ).toBeGreaterThan(8)
  })

  it('colours the edge from tokens and keeps it independent of the background', () => {
    const white = styleToCss({
      ...DEFAULT_SUBTITLE_STYLE,
      edgeColor: 'white',
      backgroundOpacity: 0,
    })
    expect(white.strokeColor).toBe('var(--color-neutral-50)')
    expect(white.backgroundColor).toBe('rgb(0 0 0 / 0)')
    expect(white.strokeWidth).not.toBe('0')
  })

  it('draws the shadow edge with no stroke', () => {
    const shadow = styleToCss({ ...DEFAULT_SUBTITLE_STYLE, edge: 'shadow' })
    expect(shadow.strokeWidth).toBe('0')
    expect(shadow.textShadow).toContain('0 0.04em 0.08em rgb(0 0 0)')
  })
})

describe('stored subtitle style', () => {
  it('falls back per field for invalid values', () => {
    const prefs = sanitizePrefs({
      subtitles: {
        font: 'comic',
        size: 500,
        color: 'yellow',
        backgroundOpacity: 0.3,
      },
    })
    expect(prefs.subtitles).toEqual({
      ...DEFAULT_SUBTITLE_STYLE,
      color: 'yellow',
      backgroundOpacity: 0.3,
    })
    expect(DEFAULT_PREFS.subtitles).toEqual(DEFAULT_SUBTITLE_STYLE)
  })

  it('migrates a style stored before the edge fields existed', () => {
    const prefs = sanitizePrefs({
      subtitles: { color: 'yellow', outline: 'thick' },
    })
    expect(prefs.subtitles.outline).toBe('thick')
    expect(prefs.subtitles.edge).toBe('outline')
    expect(prefs.subtitles.edgeColor).toBe('black')
    expect(
      sanitizePrefs({ subtitles: { edge: 'glow', edgeColor: 'pink' } })
        .subtitles
    ).toMatchObject({ edge: 'outline', edgeColor: 'black' })
  })
})

describe('queue autoNext preference', () => {
  it('goes on for every kind by default and keeps only known kinds', () => {
    expect(DEFAULT_PREFS.queue.autoNext).toEqual(['episode', 'manga', 'music'])
    expect(sanitizePrefs({}).queue.autoNext).toEqual([
      'episode',
      'manga',
      'music',
    ])
    expect(
      sanitizePrefs({ queue: { autoNext: ['music', 'x'] } }).queue.autoNext
    ).toEqual(['music'])
    expect(sanitizePrefs({ queue: { autoNext: 'no' } }).queue.autoNext).toEqual(
      ['episode', 'manga', 'music']
    )
  })
})
