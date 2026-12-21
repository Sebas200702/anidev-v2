/**
 * Unit test of the character-name variants used by the LLM entry
 * resolution (S23).
 *
 * @module domains/search/__tests__/repositories/anime-character-match
 */
import { nameVariants } from '@search/repositories/anime-character-match/repository'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@db/client', () => ({ db: {} }))

describe('nameVariants', () => {
  it('adds the catalog "Last, First" order for a two-word name', () => {
    expect(nameVariants(['Yuno Grinberryall', 'Asta', '  '])).toEqual([
      'yuno grinberryall',
      'grinberryall, yuno',
      'asta',
    ])
  })
})
