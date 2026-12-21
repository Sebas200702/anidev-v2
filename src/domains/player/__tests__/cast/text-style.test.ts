/**
 * Tests for the app subtitle style to Cast text style mapper (S8).
 *
 * @module domains/player/__tests__/cast/text-style
 */
import { toCastTextStyle } from '@player/cast/text-style'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import type { SubtitleStyle } from '@player/types'
import { describe, expect, it } from 'vitest'

const style = (patch: Partial<SubtitleStyle> = {}): SubtitleStyle => ({
  ...DEFAULT_SUBTITLE_STYLE,
  ...patch,
})

describe('toCastTextStyle', () => {
  it('maps size to the font scale', () => {
    expect(toCastTextStyle(style({ size: 150 })).fontScale).toBe(1.5)
    expect(toCastTextStyle(style({ size: 50 })).fontScale).toBe(0.5)
  })

  it('writes colors as #RRGGBBAA', () => {
    const mapped = toCastTextStyle(
      style({ color: 'yellow', backgroundOpacity: 0.5, edgeColor: 'white' })
    )
    expect(mapped.foregroundColor).toBe('#f4d35eff')
    expect(mapped.backgroundColor).toBe('#00000080')
    expect(mapped.edgeColor).toBe('#f6f6f6ff')
  })

  it('maps the edge kind and drops it when the outline is none', () => {
    expect(toCastTextStyle(style({ edge: 'outline' })).edgeType).toBe('outline')
    expect(toCastTextStyle(style({ edge: 'shadow' })).edgeType).toBe(
      'dropShadow'
    )
    const flat = toCastTextStyle(style({ outline: 'none' }))
    expect(flat.edgeType).toBe('none')
    expect(flat.edgeColor).toBeUndefined()
  })

  it('maps the font to a generic family the receiver has', () => {
    expect(toCastTextStyle(style({ font: 'body' })).fontFamily).toBe(
      'sans-serif'
    )
    expect(toCastTextStyle(style({ font: 'serif' })).fontFamily).toBe('serif')
    expect(toCastTextStyle(style({ font: 'mono' })).fontFamily).toBe(
      'monospace'
    )
  })
})

describe('toCastTextStyle defaults', () => {
  it('degrades unknown values to the overlay defaults', () => {
    const mapped = toCastTextStyle(
      style({ color: 'pink', font: 'comic', size: Number.NaN } as never)
    )
    expect(mapped.foregroundColor).toBe('#f6f6f6ff')
    expect(mapped.fontFamily).toBe('sans-serif')
    expect(mapped.fontScale).toBe(1)
  })
})
