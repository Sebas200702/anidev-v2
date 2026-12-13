/**
 * Tests for the lyric tab helpers of the song page.
 *
 * @module domains/music/__tests__/components/music-lyrics-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  getLineText,
  toLyricsData,
  getLyricTabs,
  getTranslationLayers,
} from '@music/components/music-lyrics/helpers'

const lines = [
  { timeMs: 1000, text: '勇者', romaji: 'yuusha', es: 'héroe', en: 'hero' },
  { timeMs: 2000, text: '光', romaji: 'hikari', es: 'luz' },
]

describe('getLyricTabs', () => {
  it('enables a tab only when some line has that layer', () => {
    expect(getLyricTabs(lines)).toEqual([
      { id: 'original', label: 'Original', isDisabled: false },
      { id: 'romaji', label: 'Romaji', isDisabled: false },
      { id: 'translation', label: 'Traducción', isDisabled: false },
    ])
  })

  it('disables a tab without data and says why', () => {
    expect(getLyricTabs([{ text: 'a' }])).toEqual([
      { id: 'original', label: 'Original', isDisabled: false },
      {
        id: 'romaji',
        label: 'Romaji',
        isDisabled: true,
        reason: 'Esta letra no tiene romaji',
      },
      {
        id: 'translation',
        label: 'Traducción',
        isDisabled: true,
        reason: 'Esta letra no tiene traducción',
      },
    ])
  })
})

describe('getTranslationLayers', () => {
  it('lists the translation layers present, Spanish first', () => {
    expect(getTranslationLayers(lines)).toEqual([
      { id: 'es', label: 'Español' },
      { id: 'en', label: 'English' },
    ])
    expect(getTranslationLayers([{ text: 'a', translation: 'b' }])).toEqual([
      { id: 'translation', label: 'Traducción' },
    ])
    expect(getTranslationLayers([{ text: 'a' }])).toEqual([])
  })
})

describe('getLineText', () => {
  it('reads the layer of the active tab, falling back to the original', () => {
    expect(getLineText(lines[0], 'original', 'es')).toBe('勇者')
    expect(getLineText(lines[0], 'romaji', 'es')).toBe('yuusha')
    expect(getLineText(lines[0], 'translation', 'en')).toBe('hero')
    expect(getLineText(lines[1], 'translation', 'en')).toBe('光')
  })
})

describe('toLyricsData', () => {
  it('keeps synced lyrics synced when every line has a time', () => {
    expect(
      toLyricsData({
        source: 'lrclib',
        synced: true,
        aligned: false,
        lines: [{ timeMs: 1000, text: 'a' }],
      })
    ).toEqual({
      lines: [{ timeMs: 1000, text: 'a' }],
      isSynced: true,
      isPending: false,
    })
  })

  it('treats lyrics with an untimed line as plain', () => {
    expect(
      toLyricsData({
        source: 'x',
        synced: true,
        aligned: false,
        lines: [{ timeMs: 1000, text: 'a' }, { text: 'b' }],
      })?.isSynced
    ).toBe(false)
  })

  it('is null without lyrics or without lines', () => {
    expect(toLyricsData(null)).toBeNull()
    expect(
      toLyricsData({ source: 'x', synced: false, aligned: false, lines: [] })
    ).toBeNull()
  })
})
