/**
 * Tests for {@link escapeLike}.
 *
 * @module shared/utils/__tests__/escape-like
 */
import { describe, expect, it } from 'vitest'
import { escapeLike } from '@shared/utils/string'

describe('escapeLike', () => {
  it('escapes percent, underscore and backslash', () => {
    expect(escapeLike('100%_done\\')).toBe('100\\%\\_done\\\\')
  })

  it('leaves plain text untouched', () => {
    expect(escapeLike('Cowboy Bebop')).toBe('Cowboy Bebop')
  })
})
