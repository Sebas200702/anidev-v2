/**
 * Unit tests for BCP-47 subtitle language normalization and source language metadata.
 *
 * @module domains/streaming/__tests__/languages
 */
import { describe, expect, it } from 'vitest'
import {
  normalizeSubtitleLanguage,
  resolveSourceLanguageMetadata,
} from '@streaming/languages'

const expectCode = (raw: string, code: string, label?: string) =>
  expect(normalizeSubtitleLanguage(raw, label)?.code).toBe(code)

describe('normalizeSubtitleLanguage', () => {
  it.each([
    ['sp', 'es'],
    ['spa', 'es'],
    ['Spanish', 'es'],
    ['es', 'es'],
    ['es-419', 'es-419'],
    ['Spanish (Latin America)', 'es-419'],
    ['po', 'pt'],
    ['por', 'pt'],
    ['Portuguese', 'pt'],
    ['pob', 'pt-BR'],
    ['pt-BR', 'pt-BR'],
    ['pt-br', 'pt-BR'],
    ['en', 'en'],
    ['eng', 'en'],
    ['English', 'en'],
    ['fr', 'fr'],
    ['fra', 'fr'],
    ['fre', 'fr'],
    ['French', 'fr'],
    ['de', 'de'],
    ['deu', 'de'],
    ['ger', 'de'],
    ['ge', 'de'],
    ['it', 'it'],
    ['ita', 'it'],
    ['ja', 'ja'],
    ['jpn', 'ja'],
    ['ko', 'ko'],
    ['kor', 'ko'],
    ['ar', 'ar'],
    ['ara', 'ar'],
    ['ru', 'ru'],
    ['rus', 'ru'],
    ['Russian', 'ru'],
    ['zh', 'zh-Hans'],
    ['ch', 'zh-Hans'],
    ['chi', 'zh-Hans'],
    ['zh-hans', 'zh-Hans'],
    ['zh-Hans', 'zh-Hans'],
    ['zh-tw', 'zh-Hant'],
    ['zh-TW', 'zh-Hant'],
    ['zht', 'zh-Hant'],
    ['id', 'id'],
    ['in', 'id'],
    ['ind', 'id'],
    ['tr', 'tr'],
    ['tu', 'tr'],
    ['tur', 'tr'],
    ['du', 'nl'],
    ['nl', 'nl'],
    ['vi', 'vi'],
    ['pl', 'pl'],
    ['pol', 'pl'],
    ['th', 'th'],
    ['tha', 'th'],
  ])('normalizes %s to %s', (raw, code) => expectCode(raw, code))

  it('uses the label to disambiguate Miruro truncations', () => {
    expectCode('po', 'pl', 'POL')
    expectCode('po', 'pt', 'POR')
    expectCode('po', 'pt-BR', 'Português (Brasil)')
    expectCode('sp', 'es-419', 'Español Latino')
    expectCode('sp', 'es', 'Español Europeo')
  })

  it('produces native labels', () => {
    expect(normalizeSubtitleLanguage('spa')?.label).toBe('Español')
    expect(normalizeSubtitleLanguage('eng')?.label).toBe('English')
    expect(normalizeSubtitleLanguage('jpn')?.label).toBe('日本語')
    expect(normalizeSubtitleLanguage('es-419')?.label).toMatch(/^Español/)
  })

  it('trims surrounding whitespace and matches case-insensitively', () => {
    expect(normalizeSubtitleLanguage('  SPANISH (LATIN AMERICA)  ')?.code).toBe(
      'es-419'
    )
  })

  it('returns null for unknown values so callers drop the entry', () => {
    expect(normalizeSubtitleLanguage('  Klingon  ')).toBeNull()
  })
})

describe('resolveSourceLanguageMetadata', () => {
  it('marks jkanime as ja audio with es hardsub regardless of external subtitles', () => {
    expect(resolveSourceLanguageMetadata('jkanime', 'sub', false)).toEqual({
      audioLanguage: 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
      hasSubtitles: true,
    })
    expect(resolveSourceLanguageMetadata('jkanime', 'sub', true)).toEqual({
      audioLanguage: 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
      hasSubtitles: true,
    })
  })

  it('marks dub sources as en audio with softsub when external subtitles exist', () => {
    expect(resolveSourceLanguageMetadata('sun', 'dub', true)).toEqual({
      audioLanguage: 'en',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    })
    expect(resolveSourceLanguageMetadata('sun', 'dub', false)).toEqual({
      audioLanguage: 'en',
      subtitleType: 'none',
      hardsubLanguage: null,
      hasSubtitles: false,
    })
  })

  it('marks default sub sources as ja audio with softsub or none based on external subtitles', () => {
    expect(resolveSourceLanguageMetadata('sun', 'sub', true)).toEqual({
      audioLanguage: 'ja',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    })
    expect(resolveSourceLanguageMetadata('hop', 'sub', false)).toEqual({
      audioLanguage: 'ja',
      subtitleType: 'none',
      hardsubLanguage: null,
      hasSubtitles: false,
    })
  })

  it('prefers the row audioLanguage and hardsubLanguage over the guess', () => {
    expect(
      resolveSourceLanguageMetadata('sun', 'dub', false, {
        audioLanguage: 'es-419',
        hardsubLanguage: null,
      })
    ).toEqual({
      audioLanguage: 'es-419',
      subtitleType: 'none',
      hardsubLanguage: null,
      hasSubtitles: false,
    })
    expect(
      resolveSourceLanguageMetadata('henaojara', 'sub', false, {
        audioLanguage: 'ja',
        hardsubLanguage: 'es',
      })
    ).toEqual({
      audioLanguage: 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
      hasSubtitles: true,
    })
  })

  it('falls back to the guess when the row columns are null or unknown', () => {
    expect(
      resolveSourceLanguageMetadata('sun', 'dub', true, {
        audioLanguage: null,
        hardsubLanguage: null,
      }).audioLanguage
    ).toBe('en')
    expect(
      resolveSourceLanguageMetadata('sun', 'sub', true, {
        audioLanguage: 'klingon',
      }).audioLanguage
    ).toBe('ja')
  })
})
