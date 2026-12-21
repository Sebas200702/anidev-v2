/**
 * Unit tests for the chapter language picker logic.
 *
 * @module domains/manga/__tests__/services/manga-chapter-language
 */
import { describe, expect, it } from 'vitest'
import {
  orderLanguages,
  pickLanguage,
} from '@manga/services/manga-chapters/language'

const summary = [
  { language: 'en', count: 100 },
  { language: 'es', count: 40 },
  { language: 'fr', count: 40 },
  { language: 'pt-BR', count: 5 },
]

describe('orderLanguages', () => {
  it('puts the preferred language first, the rest by count then code', () => {
    const codes = orderLanguages(summary, 'pt-BR').map((l) => l.language)
    expect(codes).toEqual(['pt-BR', 'en', 'es', 'fr'])
  })

  it('orders by count when there is no (or an unavailable) preference', () => {
    const expected = ['en', 'es', 'fr', 'pt-BR']
    expect(orderLanguages(summary).map((l) => l.language)).toEqual(expected)
    expect(orderLanguages(summary, 'de').map((l) => l.language)).toEqual(
      expected
    )
  })

  it('does not mutate its input', () => {
    const copy = [...summary]
    orderLanguages(summary, 'fr')
    expect(summary).toEqual(copy)
  })
})

describe('pickLanguage', () => {
  it('keeps an available requested language', () => {
    expect(pickLanguage(summary, 'es')).toEqual({ chosen: 'es' })
  })

  it('picks the language with most chapters when nothing is requested', () => {
    expect(pickLanguage(summary)).toEqual({ chosen: 'en' })
  })

  it('falls back to the best available and reports the missed language', () => {
    expect(pickLanguage(summary, 'de')).toEqual({
      chosen: 'en',
      missing: 'de',
    })
  })

  it('returns undefined for no languages', () => {
    expect(pickLanguage([], 'en')).toBeUndefined()
  })
})
