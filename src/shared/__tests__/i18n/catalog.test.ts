import { describe, expect, it } from 'vitest'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'

const es = catalogDictionary('es-419')

describe('catalogLabel', () => {
  it('translates a stored value whatever its case', () => {
    expect(catalogLabel(es, 'Action')).toBe('Acción')
    expect(catalogLabel(es, 'FINISHED AIRING')).toBe('Finalizado')
    expect(catalogLabel(es, 'on_hiatus')).toBe('En pausa')
  })

  it('keeps fan terms and unknown values as written', () => {
    expect(catalogLabel(es, 'Isekai')).toBe('Isekai')
    expect(catalogLabel(es, 'Something New')).toBe('Something New')
  })

  it('has nothing to translate in English', () => {
    expect(catalogDictionary('en')).toEqual({})
  })
})
