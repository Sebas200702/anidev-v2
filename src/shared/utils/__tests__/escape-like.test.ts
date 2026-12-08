/**
 * Tests for {@link escapeLike} and {@link containsLike}.
 *
 * @module shared/utils/__tests__/escape-like
 */
import { describe, expect, it } from 'vitest'
import { containsLike, escapeLike } from '@shared/utils/string'

describe('escapeLike', () => {
  it('escapes percent, underscore and backslash', () => {
    expect(escapeLike('100%_done\\')).toBe('100\\%\\_done\\\\')
  })

  it('escapes the escape character itself first', () => {
    expect(escapeLike('a\\b%')).toBe('a\\\\b\\%')
  })

  it('leaves plain text untouched', () => {
    expect(escapeLike('Cowboy Bebop')).toBe('Cowboy Bebop')
  })
})

describe('containsLike', () => {
  it('wraps the escaped term in % wildcards', () => {
    expect(containsLike('100%_pure')).toBe('%100\\%\\_pure%')
  })

  it('escapes the escape character first', () => {
    expect(containsLike('a\\b')).toBe('%a\\\\b%')
    expect(containsLike('\\%')).toBe('%\\\\\\%%')
  })

  it('matches everything for an empty term', () => {
    expect(containsLike('')).toBe('%%')
  })
})
