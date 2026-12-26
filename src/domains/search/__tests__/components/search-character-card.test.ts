/**
 * Tests for the SearchCharacterCard helpers.
 *
 * @module domains/search/__tests__/components/search-character-card
 */
import { describe, expect, it } from 'vitest'
import {
  getCharacterCardHref,
  getCharacterVoice,
} from '@search/components/search-character-card/helpers'

describe('getCharacterVoice', () => {
  it('prefers the Japanese actor, in reading order', () => {
    expect(
      getCharacterVoice([
        { name: 'Rodak, Mallorie', language: 'English' },
        { name: 'Tanezaki, Atsumi', language: 'Japanese' },
      ])
    ).toEqual({ name: 'Atsumi Tanezaki', language: 'Japanese' })
  })

  it('falls back to the first actor', () => {
    expect(
      getCharacterVoice([{ name: 'Rodak, Mallorie', language: 'English' }])
    ).toEqual({ name: 'Mallorie Rodak', language: 'English' })
  })

  it('is undefined without a cast', () => {
    expect(getCharacterVoice([])).toBeUndefined()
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
