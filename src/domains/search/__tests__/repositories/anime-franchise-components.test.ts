/**
 * Unit tests for the franchise components helper (S19).
 *
 * @module domains/search/__tests__/repositories/anime-franchise-components
 */
import {
  FRANCHISE_RELATION_TYPES,
  toComponents,
} from '@search/repositories/anime-franchise/components'
import { describe, expect, it } from 'vitest'

describe('toComponents', () => {
  it('merges seeds linked transitively and keeps others apart, deterministically', () => {
    const links = [
      { seed: 9, reached: 9 },
      { seed: 5, reached: 5 },
      { seed: 5, reached: 3 },
      { seed: 3, reached: 5 },
      { seed: 3, reached: 3 },
      { seed: 3, reached: 7 },
      { seed: 7, reached: 7 },
    ]
    expect(toComponents(links)).toEqual([[3, 5, 7], [9]])
    expect(toComponents([...links].reverse())).toEqual([[3, 5, 7], [9]])
  })

  it('returns nothing without links', () => {
    expect(toComponents([])).toEqual([])
  })

  it('counts franchise relations only (no adaptations or loose links)', () => {
    expect(FRANCHISE_RELATION_TYPES).not.toContain('Adaptation')
    expect(FRANCHISE_RELATION_TYPES).not.toContain('Other')
    expect(FRANCHISE_RELATION_TYPES).toContain('Sequel')
  })
})
