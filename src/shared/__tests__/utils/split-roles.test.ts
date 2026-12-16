/**
 * Tests for {@link splitRoles} and {@link splitUniqueRoles}.
 *
 * @module shared/__tests__/utils/split-roles
 */
import { describe, expect, it } from 'vitest'
import { splitRoles, splitUniqueRoles } from '@utils/split-roles'

describe('splitRoles', () => {
  it('splits on top-level commas', () => {
    expect(splitRoles('Director,Producer, Script')).toEqual([
      'Director',
      'Producer',
      'Script',
    ])
  })

  it('keeps commas inside parentheses', () => {
    expect(splitRoles('Key Animation (eps 1, 3), Director')).toEqual([
      'Key Animation (eps 1, 3)',
      'Director',
    ])
  })

  it('drops empty parts and tolerates unbalanced parentheses', () => {
    expect(splitRoles(' , Director,, ')).toEqual(['Director'])
    expect(splitRoles('Art) , Music')).toEqual(['Art)', 'Music'])
  })
})

describe('splitUniqueRoles', () => {
  it('dedupes across texts keeping first-seen order', () => {
    expect(
      splitUniqueRoles(['Director, Script', 'Script (1, 2)', 'Script'])
    ).toEqual(['Director', 'Script', 'Script (1, 2)'])
  })
})
