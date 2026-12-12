/**
 * Unit tests for the lyric language layers.
 *
 * @module domains/player/__tests__/utils/lyric-layers
 */
import { getAvailableLayers, getLineLayers } from '@player/utils/lyric-timing'
import { describe, expect, it } from 'vitest'

const line = {
  timeMs: 0,
  text: 'こんにちは',
  romaji: 'konnichiwa',
  es: 'hola',
}

describe('getAvailableLayers', () => {
  it('always offers the original and what the API provides', () => {
    expect(getAvailableLayers([line, { text: 'x' }])).toEqual([
      'original',
      'romaji',
      'es',
    ])
    expect(getAvailableLayers([{ text: 'x', translation: 't' }])).toEqual([
      'original',
      'translation',
    ])
    expect(getAvailableLayers([])).toEqual(['original'])
  })
})

describe('getLineLayers', () => {
  it('returns the active layers in a fixed order, skipping missing ones', () => {
    expect(getLineLayers(line, ['es', 'original', 'en'])).toEqual([
      { layer: 'original', text: 'こんにちは' },
      { layer: 'es', text: 'hola' },
    ])
  })

  it('falls back to the original when nothing is active', () => {
    expect(getLineLayers(line, [])).toEqual([
      { layer: 'original', text: 'こんにちは' },
    ])
    expect(getLineLayers(line, ['en'])).toEqual([
      { layer: 'original', text: 'こんにちは' },
    ])
  })
})
