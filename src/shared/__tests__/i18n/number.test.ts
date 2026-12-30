import { describe, expect, it } from 'vitest'
import { groupNumber, localizeNumber } from '@shared/i18n/format/number'

describe('localizeNumber', () => {
  it('keeps the input in English and Latin American Spanish', () => {
    for (const locale of [undefined, 'en', 'es-419'] as const) {
      expect(localizeNumber(locale, '29,826')).toBe('29,826')
      expect(localizeNumber(locale, '8.40')).toBe('8.40')
      expect(groupNumber(locale, 29826)).toBe('29,826')
    }
  })

  it('writes Brazilian Portuguese separators and compact words', () => {
    expect(groupNumber('pt-BR', 1234567)).toBe('1.234.567')
    expect(localizeNumber('pt-BR', '8.40')).toBe('8,40')
    expect(localizeNumber('pt-BR', '29,400+')).toBe('29.400+')
    expect(localizeNumber('pt-BR', '1.25×')).toBe('1,25×')
    expect(localizeNumber('pt-BR', '2.0 KB')).toBe('2,0 KB')
    expect(localizeNumber('pt-BR', '1.2K')).toBe('1,2\u00a0mil')
    expect(localizeNumber('pt-BR', '3M')).toBe('3\u00a0mi')
  })

  it('leaves names and dates alone', () => {
    for (const text of ['Mob Psycho 100', 'Jan 1, 2020', '2020', 'v1.2.3'])
      expect(localizeNumber('pt-BR', text)).toBe(text)
  })
})
