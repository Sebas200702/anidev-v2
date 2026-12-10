/**
 * Unit tests for the remembered folded filter groups.
 *
 * @module domains/search/__tests__/components/filter-collapse
 */
import { describe, expect, it } from 'vitest'
import {
  parseCollapsed,
  withGroupState,
} from '@search/components/search-filters/collapse-state'

describe('parseCollapsed', () => {
  it('reads the stored group names', () => {
    expect(parseCollapsed('["genre","demo"]')).toEqual(['genre', 'demo'])
  })

  it('ignores missing, broken or foreign values', () => {
    expect(parseCollapsed(null)).toEqual([])
    expect(parseCollapsed('{oops')).toEqual([])
    expect(parseCollapsed('{"a":1}')).toEqual([])
    expect(parseCollapsed('["genre",3]')).toEqual(['genre'])
  })
})

describe('withGroupState', () => {
  it('adds a folded group once and drops an opened one', () => {
    expect(withGroupState(['genre'], 'demo', false)).toEqual(['genre', 'demo'])
    expect(withGroupState(['genre'], 'genre', false)).toEqual(['genre'])
    expect(withGroupState(['genre', 'demo'], 'genre', true)).toEqual(['demo'])
  })
})
