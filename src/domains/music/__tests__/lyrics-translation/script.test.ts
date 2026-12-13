/**
 * Tests for script and language detection of lyric text.
 *
 * @module domains/music/__tests__/lyrics-translation/script
 */
import { describe, expect, it } from 'vitest'
import {
  detectLanguage,
  detectScript,
  getLanguageLabel,
} from '@music/services/lyrics-translation/script'

describe('detectScript', () => {
  it.each([
    ['ながすぎる たびじから', 'kana'],
    ['カタカナ', 'kana'],
    ['君の名は', 'kana'],
    ['我爱你', 'han'],
    ['사랑해', 'hangul'],
    ['Naga sugiru tabiji kara', 'latin'],
    ['¡Hola, qué tal!', 'latin'],
    ['123 ...', 'other'],
  ])('%s -> %s', (text, script) => {
    expect(detectScript(text)).toBe(script)
  })
})

describe('detectLanguage', () => {
  it('maps scripts to languages, latin stays undetermined', () => {
    expect(detectLanguage('こんにちは')).toBe('ja')
    expect(detectLanguage('我爱你')).toBe('zh')
    expect(detectLanguage('사랑해')).toBe('ko')
    expect(detectLanguage('hello')).toBe('und')
  })
})

describe('getLanguageLabel', () => {
  it('names known codes honestly and falls back to Translation', () => {
    expect(getLanguageLabel('zh')).toBe('Chinese')
    expect(getLanguageLabel('es')).toBe('Spanish')
    expect(getLanguageLabel('und')).toBe('Translation')
  })
})
