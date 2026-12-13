/**
 * Unit tests for the lyric language layers.
 *
 * @module domains/player/__tests__/utils/lyric-layers
 */
import {
  getAvailableLayers,
  getLayerOptions,
  getLineLayers,
} from '@player/utils/lyric-timing'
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
    expect(getAvailableLayers([{ text: 'x', tr: { zh: 't' } }])).toEqual([
      'original',
      'zh',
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

describe('getLineLayers with language codes', () => {
  it('draws translations by code after original and romaji', () => {
    const multi = { text: 'あ', romaji: 'a', tr: { zh: '啊', es: 'ah' } }
    expect(getLineLayers(multi, ['zh', 'es', 'romaji', 'original'])).toEqual([
      { layer: 'original', text: 'あ' },
      { layer: 'romaji', text: 'a' },
      { layer: 'es', text: 'ah' },
      { layer: 'zh', text: '啊' },
    ])
  })
})

describe('getLayerOptions', () => {
  const byLayer = (options: ReturnType<typeof getLayerOptions>) =>
    Object.fromEntries(options.map((option) => [option.layer, option]))

  it('enables toggles strictly by availability', () => {
    const options = byLayer(getLayerOptions([{ text: 'x' }], {}))
    expect(options.original.isEnabled).toBe(true)
    expect(options.romaji).toMatchObject({
      isEnabled: false,
      hint: 'No Romaji lyrics for this song',
    })
    expect(options.es.isEnabled).toBe(false)
    expect(options.en.hint).toBe('No English lyrics for this song')
  })

  it('explains latin lyrics instead of offering romaji', () => {
    const options = byLayer(
      getLayerOptions([{ text: 'Naga sugiru' }], { romajiStatus: 'latin' })
    )
    expect(options.romaji).toMatchObject({
      isEnabled: false,
      hint: 'Already in Latin script',
    })
  })

  it('enables on-demand languages and labels extra ones honestly', () => {
    const options = byLayer(
      getLayerOptions([{ text: 'あ', romaji: 'a', tr: { zh: '啊' } }], {
        languages: [
          { code: 'zh', label: 'Chinese', state: 'ready' },
          { code: 'es', label: 'Spanish', state: 'on-demand' },
        ],
        loading: ['es'],
      })
    )
    expect(options.romaji.isEnabled).toBe(true)
    expect(options.zh).toMatchObject({ label: 'Chinese', isEnabled: true })
    expect(options.es).toMatchObject({ isEnabled: true, isLoading: true })
    expect(options.en.isEnabled).toBe(false)
  })
})
