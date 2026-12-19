/**
 * Unit tests for the remembered chapter language.
 *
 * @module domains/manga/__tests__/utils/manga-language-preference
 */
import { describe, expect, it } from 'vitest'
import {
  parseLanguagePreference,
  pickRequestedLanguage,
} from '@manga/utils/manga-language-preference'

describe('parseLanguagePreference', () => {
  it.each(['en', 'es-419', 'pt-BR', 'zh-Hans', 'fil'])('accepts %s', (code) => {
    expect(parseLanguagePreference(code)).toBe(code)
  })

  it.each(['', 'x', '<script>', 'en;evil', 'a'.repeat(40), null, undefined])(
    'rejects %s',
    (value) => {
      expect(parseLanguagePreference(value)).toBeUndefined()
    }
  )
})

describe('pickRequestedLanguage', () => {
  it('prefers the explicit query over the remembered cookie', () => {
    expect(pickRequestedLanguage('fr', 'es')).toBe('fr')
  })

  it('uses the remembered language when the query is absent or invalid', () => {
    expect(pickRequestedLanguage(null, 'es')).toBe('es')
    expect(pickRequestedLanguage('<x>', 'es')).toBe('es')
    expect(pickRequestedLanguage(null, null)).toBeUndefined()
  })
})
