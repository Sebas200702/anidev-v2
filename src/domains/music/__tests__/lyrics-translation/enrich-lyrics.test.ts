/**
 * Tests for the lyrics enrichment: romaji, labeled translations, availability.
 *
 * @module domains/music/__tests__/lyrics-translation/enrich-lyrics
 */
import { describe, expect, it, vi } from 'vitest'
import { enrichLyrics } from '@music/services/music-lyrics/enrich'
import type { MusicLyrics } from '@music/services/music-lyrics/types'

const base = (lines: MusicLyrics['lines']): MusicLyrics => ({
  source: 'netease',
  synced: true,
  aligned: false,
  lines,
})

const disabled = {
  isEnabled: false,
  translate: vi.fn(),
}

describe('enrichLyrics', () => {
  it('adds romaji per line for kana lyrics, keeping timestamps', async () => {
    const out = await enrichLyrics(
      1,
      base([
        { timeMs: 1000, text: 'ながすぎる' },
        { timeMs: 2000, text: '君の名は' },
      ]),
      { translator: disabled }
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

  it('keeps the end time and word timing of aligned cut lines', async () => {
    const words = [{ text: 'Nobody', startMs: 500, endMs: 990 }]
    const out = await enrichLyrics(
      1,
      base([{ timeMs: 500, endMs: 3700, text: 'Nobody', words }]),
      { translator: disabled }
    )
    expect(out.lines[0]).toMatchObject({ timeMs: 500, endMs: 3700, words })
  })

  it('reports latin lyrics and offers no romaji', async () => {
    const out = await enrichLyrics(
      1,
      base([{ timeMs: 1000, text: 'Naga sugiru tabiji kara' }]),
      { translator: disabled }
    )
    expect(out.romajiStatus).toBe('latin')
    expect(out.lines[0].romaji).toBeUndefined()
  })

  it('moves the generic translation into a honestly labeled language', async () => {
    const out = await enrichLyrics(
      1,
      base([
        { timeMs: 1000, text: 'ながすぎる', translation: '太长了' },
        { timeMs: 2000, text: 'あ' },
      ]),
      { translator: disabled }
    )
    expect(out.translations?.zh).toEqual({
      source: 'netease',
      label: 'Chinese',
      lines: ['太长了', null],
    })
    expect(out.lines[0]).not.toHaveProperty('translation')
  })

  it('lists es and en as on-demand only when the provider is enabled', async () => {
    const lines = base([{ timeMs: 1, text: 'あ' }])
    expect(
      (await enrichLyrics(1, lines, { translator: disabled })).onDemand
    ).toEqual([])
    const out = await enrichLyrics(1, lines, {
      translator: { isEnabled: true, translate: vi.fn() },
    })
    expect(out.onDemand).toEqual([
      { code: 'es', label: 'Spanish' },
      { code: 'en', label: 'English' },
    ])
  })

  it('offers no machine translation for latin-script lyrics', async () => {
    const out = await enrichLyrics(1, base([{ timeMs: 1, text: 'hello' }]), {
      translator: { isEnabled: true, translate: vi.fn() },
    })
    expect(out.onDemand).toEqual([])
  })

  it('translates the requested language and marks it ready', async () => {
    const translate = vi.fn().mockResolvedValue(['hola'])
    const out = await enrichLyrics(1, base([{ timeMs: 1, text: 'あ' }]), {
      translator: { isEnabled: true, translate },
      lang: 'es',
    })
    expect(translate).toHaveBeenCalledWith(1, 'es', ['あ'], 'ja')
    expect(out.translations?.es).toEqual({
      source: 'machine',
      label: 'Spanish',
      lines: ['hola'],
    })
    expect(out.onDemand).toEqual([{ code: 'en', label: 'English' }])
  })

  it('keeps the on-demand entry when the provider fails', async () => {
    const out = await enrichLyrics(1, base([{ timeMs: 1, text: 'あ' }]), {
      translator: {
        isEnabled: true,
        translate: vi.fn().mockResolvedValue(undefined),
      },
      lang: 'es',
    })
    expect(out.translations?.es).toBeUndefined()
    expect(out.onDemand?.map((entry) => entry.code)).toContain('es')
  })

  it('serves stored translations and never asks the machine provider for them', async () => {
    const translate = vi.fn().mockResolvedValue(['machine'])
    const out = await enrichLyrics(
      1,
      base([{ timeMs: 1, text: 'あ', es: 'stored es', en: 'stored en' }]),
      { translator: { isEnabled: true, translate }, lang: 'es' }
    )
    expect(translate).not.toHaveBeenCalled()
    expect(out.translations?.es?.lines).toEqual(['stored es'])
    expect(out.translations?.en?.lines).toEqual(['stored en'])
    expect(out.onDemand).toEqual([])
  })

  it('machine-translates only the language the stored lines lack', async () => {
    const translate = vi.fn().mockResolvedValue(['machine en'])
    const out = await enrichLyrics(
      1,
      base([{ timeMs: 1, text: 'あ', es: 'stored es' }]),
      { translator: { isEnabled: true, translate }, lang: 'en' }
    )
    expect(translate).toHaveBeenCalledTimes(1)
    expect(out.translations?.es?.lines).toEqual(['stored es'])
    expect(out.translations?.en?.source).toBe('machine')
  })
})
