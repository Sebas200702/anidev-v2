/**
 * Tests for the lyrics enrichment: romaji, labeled translations, availability.
 *
 * @module domains/music/__tests__/lyrics-translation/enrich-lyrics
 */
import { describe, expect, it } from 'vitest'
import { enrichLyrics } from '@music/services/music-lyrics/enrich'
import type { MusicLyrics } from '@music/services/music-lyrics/types'

const base = (lines: MusicLyrics['lines']): MusicLyrics => ({
  source: 'netease',
  synced: true,
  aligned: false,
  lines,
})

describe('enrichLyrics', () => {
  it('adds romaji per line for kana lyrics, keeping timestamps', () => {
    const out = enrichLyrics(
      base([
        { timeMs: 1000, text: 'ながすぎる' },
        { timeMs: 2000, text: '君の名は' },
      ])
    )
    expect(out.romajiStatus).toBe('partial')
    expect(out.lines[0]).toEqual({
      timeMs: 1000,
      text: 'ながすぎる',
      romaji: 'nagasugiru',
    })
    expect(out.lines[1].romaji).toBeUndefined()
    expect(out.language).toBe('ja')
  })

  it('keeps the end time and word timing of aligned cut lines', () => {
    const words = [{ text: 'Nobody', startMs: 500, endMs: 990 }]
    const out = enrichLyrics(
      base([{ timeMs: 500, endMs: 3700, text: 'Nobody', words }])
    )
    expect(out.lines[0]).toMatchObject({ timeMs: 500, endMs: 3700, words })
  })

  it('reports latin lyrics and offers no romaji', () => {
    const out = enrichLyrics(
      base([{ timeMs: 1000, text: 'Naga sugiru tabiji kara' }])
    )
    expect(out.romajiStatus).toBe('latin')
    expect(out.lines[0].romaji).toBeUndefined()
  })

  it('moves the generic translation into a honestly labeled language', () => {
    const out = enrichLyrics(
      base([
        { timeMs: 1000, text: 'ながすぎる', translation: '太长了' },
        { timeMs: 2000, text: 'あ' },
      ])
    )
    expect(out.translations?.zh).toEqual({
      source: 'netease',
      label: 'Chinese',
      lines: ['太长了', null],
    })
    expect(out.lines[0]).not.toHaveProperty('translation')
  })

  it('serves stored es and en translations by language', () => {
    const out = enrichLyrics(
      base([{ timeMs: 1, text: 'あ', es: 'stored es', en: 'stored en' }])
    )
    expect(out.translations?.es?.lines).toEqual(['stored es'])
    expect(out.translations?.en?.lines).toEqual(['stored en'])
    expect(out).not.toHaveProperty('onDemand')
  })

  it('omits a language the stored lines lack', () => {
    const out = enrichLyrics(base([{ timeMs: 1, text: 'あ', es: 'stored es' }]))
    expect(out.translations?.es?.lines).toEqual(['stored es'])
    expect(out.translations?.en).toBeUndefined()
  })
})
