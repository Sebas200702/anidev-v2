import { localizeFactWords } from '@people/utils/fact-values'
import { localizeRole } from '@shared/i18n/catalog'
import { localizeCountry } from '@shared/i18n/format'
import { translator } from '@shared/i18n/translate'
import { clientText } from '@shared/i18n/translate/client'
import { describe, expect, it } from 'vitest'

describe('full closed catalogs', () => {
  it('translates a credit without splitting the commas of its detail', () => {
    expect(localizeRole('es-419', 'Key Animation (ep 1, ep 24)')).toBe(
      'Animación clave (ep 1, ep 24)'
    )
  })

  it('keeps the count or the cut detail of a card line', () => {
    expect(localizeRole('es-419', 'Director +2')).toBe('Director +2')
    expect(localizeRole('es-419', 'Producer +2')).toBe('Productor +2')
    expect(localizeRole('es-419', 'Producer (OP4 +1')).toBe('Productor (OP4 +1')
  })

  it('translates fact words and keeps unknown ones', () => {
    expect(localizeFactWords('es-419', ['Dentist', 'Zzz'])).toEqual([
      'Dentista',
      'Zzz',
    ])
    expect(localizeFactWords('en', ['Dentist'])).toEqual(['Dentist'])
  })

  it('draws an English country name in the page language', () => {
    expect(localizeCountry('es-419', 'Japan')).toBe('Japón')
    expect(localizeCountry('es-419', 'Nowhere')).toBe('Nowhere')
    expect(localizeCountry('en', 'Japan')).toBe('Japan')
  })
})

describe('words with two meanings', () => {
  it('translates each sense and shows plain English', () => {
    expect(translator('es-419')('Light::theme')).toBe('Claro')
    expect(translator('es-419')('Light')).toBe('Ligero')
    expect(translator('en')('Light::theme')).toBe('Light')
    expect(clientText('Reading::now')).toBe('Reading')
  })
})
