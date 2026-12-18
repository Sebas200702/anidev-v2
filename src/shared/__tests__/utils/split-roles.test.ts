/**
 * Tests for {@link splitRoles}.
 *
 * @module shared/__tests__/utils/split-roles
 */
import { describe, expect, it } from 'vitest'
import { splitRoles } from '@utils/split-roles'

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
