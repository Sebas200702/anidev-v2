/**
 * Unit tests for BCP-47 subtitle language normalization and source language metadata.
 *
 * @module domains/streaming/__tests__/languages
 */
import { describe, expect, it } from 'vitest'
import {
  normalizeSubtitleLanguage,
  resolveSourceLanguageMetadata,
} from '../languages'

describe('normalizeSubtitleLanguage', () => {
  it.each([
    ['sp', { code: 'es', label: 'Español' }],
    ['spa', { code: 'es', label: 'Español' }],
    ['Spanish', { code: 'es', label: 'Español' }],
    ['es', { code: 'es', label: 'Español' }],
    ['es-419', { code: 'es-419', label: 'Español (Latinoamérica)' }],
    [
      'Spanish (Latin America)',
      { code: 'es-419', label: 'Español (Latinoamérica)' },
    ],
    ['po', { code: 'pt', label: 'Português' }],
    ['por', { code: 'pt', label: 'Português' }],
    ['Portuguese', { code: 'pt', label: 'Português' }],
    ['pob', { code: 'pt-BR', label: 'Português (Brasil)' }],
    ['pt-br', { code: 'pt-BR', label: 'Português (Brasil)' }],
    ['Portuguese (Brazil)', { code: 'pt-BR', label: 'Português (Brasil)' }],
    ['en', { code: 'en', label: 'English' }],
    ['eng', { code: 'en', label: 'English' }],
    ['English', { code: 'en', label: 'English' }],
    ['fr', { code: 'fr', label: 'Français' }],
    ['fra', { code: 'fr', label: 'Français' }],
    ['fre', { code: 'fr', label: 'Français' }],
    ['French', { code: 'fr', label: 'Français' }],
    ['de', { code: 'de', label: 'Deutsch' }],
    ['deu', { code: 'de', label: 'Deutsch' }],
    ['ger', { code: 'de', label: 'Deutsch' }],
    ['German', { code: 'de', label: 'Deutsch' }],
    ['it', { code: 'it', label: 'Italiano' }],
    ['ita', { code: 'it', label: 'Italiano' }],
    ['Italian', { code: 'it', label: 'Italiano' }],
    ['ja', { code: 'ja', label: '日本語' }],
    ['jpn', { code: 'ja', label: '日本語' }],
    ['Japanese', { code: 'ja', label: '日本語' }],
    ['ko', { code: 'ko', label: '한국어' }],
    ['kor', { code: 'ko', label: '한국어' }],
    ['Korean', { code: 'ko', label: '한국어' }],
    ['ar', { code: 'ar', label: 'العربية' }],
    ['ara', { code: 'ar', label: 'العربية' }],
    ['Arabic', { code: 'ar', label: 'العربية' }],
    ['ru', { code: 'ru', label: 'Русский' }],
    ['rus', { code: 'ru', label: 'Русский' }],
    ['Russian', { code: 'ru', label: 'Русский' }],
    ['zh', { code: 'zh', label: '中文' }],
    ['zho', { code: 'zh', label: '中文' }],
    ['chi', { code: 'zh', label: '中文' }],
    ['zh-tw', { code: 'zh-TW', label: '繁體中文' }],
    ['zht', { code: 'zh-TW', label: '繁體中文' }],
    ['id', { code: 'id', label: 'Bahasa Indonesia' }],
    ['ind', { code: 'id', label: 'Bahasa Indonesia' }],
    ['tr', { code: 'tr', label: 'Türkçe' }],
    ['tur', { code: 'tr', label: 'Türkçe' }],
    ['vi', { code: 'vi', label: 'Tiếng Việt' }],
    ['vie', { code: 'vi', label: 'Tiếng Việt' }],
    ['pl', { code: 'pl', label: 'Polski' }],
    ['pol', { code: 'pl', label: 'Polski' }],
    ['th', { code: 'th', label: 'ไทย' }],
    ['tha', { code: 'th', label: 'ไทย' }],
  ])('normalizes %s to %o', (raw, expected) => {
    expect(normalizeSubtitleLanguage(raw)).toEqual(expected)
  })

  it('trims surrounding whitespace and matches case-insensitively', () => {
    expect(normalizeSubtitleLanguage('  SPANISH (LATIN AMERICA)  ')).toEqual({
      code: 'es-419',
      label: 'Español (Latinoamérica)',
    })
  })

  it('falls back to trimmed lowercase code and trimmed label for unknown values', () => {
    expect(normalizeSubtitleLanguage('  Klingon  ')).toEqual({
      code: 'klingon',
      label: 'Klingon',
    })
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
})
