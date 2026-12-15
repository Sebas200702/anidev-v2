/**
 * Unit tests for the picker's checklist selection.
 *
 * @module domains/player/__tests__/utils/queue-add-selection
 */
import { toggleSelection } from '@player/utils/queue-add'
import { describe, expect, it } from 'vitest'

const keys = ['a', 'b', 'c', 'd', 'e']

describe('toggleSelection', () => {
  it('toggles one row', () => {
    const on = toggleSelection(new Set(), keys, 'b')
    expect([...on]).toEqual(['b'])
    expect([...toggleSelection(on, keys, 'b')]).toEqual([])
  })

  it('a range click gives every row between the anchor and it the state of the clicked row', () => {
    const on = toggleSelection(new Set(['b']), keys, 'd', 'b')
    expect([...on].sort()).toEqual(['b', 'c', 'd'])
    const off = toggleSelection(on, keys, 'b', 'd')
    expect([...off]).toEqual([])
  })

  it('a range click without a known anchor toggles one row', () => {
    expect([...toggleSelection(new Set(), keys, 'c', 'zz')]).toEqual(['c'])
  })
})
