/**
 * Unit tests for the word split of the character name search.
 *
 * @module domains/people/__tests__/repositories/character-name-tokens
 */
import { describe, expect, it } from 'vitest'
import { splitNameTokens } from '@people/repositories/character-search/helpers'

describe('splitNameTokens', () => {
  it('splits on spaces and commas, lower-cased and deduplicated', () => {
    expect(splitNameTokens('Roronoa, Zoro  zoro')).toEqual(['roronoa', 'zoro'])
  })

  it('caps the number of words', () => {
    expect(splitNameTokens('a b c d e f g h')).toHaveLength(6)
  })

  it('returns nothing for blank input', () => {
    expect(splitNameTokens(' ,  ')).toEqual([])
  })
})
