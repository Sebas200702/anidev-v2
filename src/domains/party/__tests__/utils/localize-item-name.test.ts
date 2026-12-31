import { describe, expect, it } from 'vitest'
import { localizeItemName } from '@party/utils/localize-item-name'
import { translator } from '@shared/i18n/translate'

const t = translator('es-419')

describe('localizeItemName', () => {
  it('words the parts we wrote and keeps the titles', () => {
    expect(localizeItemName('12 episodes of Frieren', t)).toBe(
      '12 episodios de Frieren'
    )
    expect(localizeItemName('Frieren · Trailer · PV and 2 more', t)).toBe(
      'Frieren · Tráiler · PV y 2 más'
    )
    expect(localizeItemName('Stand by Me', t)).toBe('Stand by Me')
  })
})
