/**
 * Unit tests for the lyric style: defaults, clamping, CSS variables and
 * persistence.
 *
 * @module domains/player/__tests__/services/lyrics-style
 */
import {
  createLyricsPrefsStore,
  DEFAULT_LYRICS_STYLE,
  getLyricsStyleVars,
  normalizeLyricsStyle,
} from '@player/services/lyrics'
import { describe, expect, it } from 'vitest'

const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('normalizeLyricsStyle', () => {
  it('returns the defaults for junk', () => {
    expect(normalizeLyricsStyle(undefined)).toEqual(DEFAULT_LYRICS_STYLE)
    expect(normalizeLyricsStyle('x')).toEqual(DEFAULT_LYRICS_STYLE)
  })

  it('clamps numbers and drops unknown choices field by field', () => {
    const style = normalizeLyricsStyle({
      font: 'comic',
      size: 9,
      weight: 650,
      activeColor: 'brand',
      inactiveColor: 'pink',
      translationSize: 0.1,
      translationColor: 'green',
    })
    expect(style).toMatchObject({
      font: 'default',
      size: 1.6,
      weight: DEFAULT_LYRICS_STYLE.weight,
      activeColor: 'brand',
      inactiveColor: DEFAULT_LYRICS_STYLE.inactiveColor,
      translationSize: 0.8,
      translationColor: 'green',
    })
  })
})

describe('getLyricsStyleVars', () => {
  it('maps the style to CSS variables with tokens only', () => {
    const vars = getLyricsStyleVars({
      ...DEFAULT_LYRICS_STYLE,
      font: 'serif',
      size: 1.2,
      weight: 600,
      activeColor: 'yellow',
    })
    expect(vars['--lyrics-font-family']).toBe('ui-serif, Georgia, serif')
    expect(vars['--lyrics-scale']).toBe('1.2')
    expect(vars['--lyrics-weight']).toBe('600')
    expect(vars['--lyrics-active-color']).toBe('var(--color-warning)')
    for (const value of Object.values(vars)) expect(value).not.toMatch(/#/)
  })

  it('maps the default font to the body token', () => {
    expect(
      getLyricsStyleVars(DEFAULT_LYRICS_STYLE)['--lyrics-font-family']
    ).toBe('var(--font-body)')
  })
})

describe('lyrics style persistence', () => {
  it('starts on defaults, saves a change and restores it', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    expect(store.getState().style).toEqual(DEFAULT_LYRICS_STYLE)
    store.getState().setStyle({ size: 1.4, font: 'mono' })
    const restored = createLyricsPrefsStore(storage).getState()
    expect(restored.style).toMatchObject({ size: 1.4, font: 'mono' })
  })

  it('clamps an out-of-range change and resets to defaults', () => {
    const store = createLyricsPrefsStore(createStorage())
    store.getState().setStyle({ size: 5 })
    expect(store.getState().style.size).toBe(1.6)
    store.getState().resetStyle()
    expect(store.getState().style).toEqual(DEFAULT_LYRICS_STYLE)
  })

  it('keeps layers and sync when the style changes', () => {
    const storage = createStorage()
    const store = createLyricsPrefsStore(storage)
    store.getState().setSync('auto')
    store.getState().setStyle({ weight: 700 })
    const restored = createLyricsPrefsStore(storage).getState()
    expect(restored.sync).toBe('auto')
    expect(restored.style.weight).toBe(700)
  })
})

describe('background preference', () => {
  it('defaults to vivid, also for stored styles without the field', () => {
    expect(DEFAULT_LYRICS_STYLE.background).toBe('vivid')
    expect(normalizeLyricsStyle({ font: 'serif' }).background).toBe('vivid')
  })

  it('keeps valid values and drops invalid ones', () => {
    expect(normalizeLyricsStyle({ background: 'off' }).background).toBe('off')
    expect(normalizeLyricsStyle({ background: 'subtle' }).background).toBe(
      'subtle'
    )
    expect(normalizeLyricsStyle({ background: 'neon' }).background).toBe(
      'vivid'
    )
  })
})
