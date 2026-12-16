/**
 * Tests for the SearchCharacterCard helpers.
 *
 * @module domains/search/__tests__/components/search-character-card
 */
import { describe, expect, it } from 'vitest'
import {
  getCharacterCardHref,
  getCharacterVoiceLine,
} from '@search/components/search-character-card/helpers'

describe('getCharacterVoiceLine', () => {
  it('names the Japanese voice actor first, in reading order', () => {
    expect(
      getCharacterVoiceLine([
        { name: 'Rodak, Mallorie', language: 'English' },
        { name: 'Tanezaki, Atsumi', language: 'Japanese' },
      ])
    ).toBe('CV Atsumi Tanezaki')
  })

  it('falls back to any voice actor, then to nothing', () => {
    expect(
      getCharacterVoiceLine([{ name: 'Rodak, Mallorie', language: 'English' }])
    ).toBe('CV Mallorie Rodak')
    expect(getCharacterVoiceLine([])).toBeUndefined()
  })
})

describe('getCharacterCardHref', () => {
  it('links to the character page with its slug', () => {
    expect(getCharacterCardHref({ malId: 422, name: 'Guts' })).toBe(
      '/character/422/guts'
    )
    expect(getCharacterCardHref({ malId: 27, name: 'Zoldyck, Killua' })).toBe(
      '/character/27/killua-zoldyck'
    )
  })
})
