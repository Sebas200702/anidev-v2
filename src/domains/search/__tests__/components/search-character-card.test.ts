/**
 * Tests for the SearchCharacterCard helpers.
 *
 * @module domains/search/__tests__/components/search-character-card
 */
import { describe, expect, it } from 'vitest'
import { getCharacterCardHref } from '@search/components/search-character-card/helpers'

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
