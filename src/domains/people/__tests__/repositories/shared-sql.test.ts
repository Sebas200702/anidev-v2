import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { containsPattern } = await import('@people/repositories/shared/sql')

describe('containsPattern', () => {
  it('wraps a plain term in wildcards', () => {
    expect(containsPattern('luffy')).toBe('%luffy%')
  })

  it('escapes LIKE wildcards so they match literally', () => {
    expect(containsPattern('100%')).toBe('%100\\%%')
    expect(containsPattern('a_b')).toBe('%a\\_b%')
  })

  it('escapes the escape character first', () => {
    expect(containsPattern('a\\b')).toBe('%a\\\\b%')
    expect(containsPattern('\\%')).toBe('%\\\\\\%%')
  })
})
