/**
 * Tests for {@link escapeLikePattern}.
 *
 * @module shared/utils/__tests__/escape-like-pattern
 */
import { describe, expect, it } from 'vitest'
import { escapeLikePattern } from '@utils/string/escape-like-pattern'

describe('escapeLikePattern', () => {
  it('leaves plain text untouched', () => {
    expect(escapeLikePattern('Cowboy Bebop')).toBe('Cowboy Bebop')
  })

  it('escapes the % and _ wildcards', () => {
    expect(escapeLikePattern('100%_pure')).toBe('100\\%\\_pure')
  })

  it('escapes the escape character itself first', () => {
    expect(escapeLikePattern('a\\b%')).toBe('a\\\\b\\%')
  })
})
