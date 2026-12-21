/**
 * Path confinement of the dev CLI scripts.
 *
 * @module domains/search/__tests__/scripts/safe-path
 */
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { resolveWithin, safeFileName } from '@scripts/lib/safe-path'

describe('resolveWithin', () => {
  const base = resolve('/srv/data')

  it('accepts paths inside the base, resolving relative ones', () => {
    expect(resolveWithin('/srv/data/a/b.json', [base])).toBe(
      join(base, 'a', 'b.json')
    )
    expect(resolveWithin('/srv/data', [base])).toBe(base)
  })

  it('rejects traversal and sibling prefixes', () => {
    expect(() => resolveWithin('/srv/data/../etc/passwd', [base])).toThrow(
      /escapes/
    )
    expect(() => resolveWithin('/srv/data-evil/x', [base])).toThrow(/escapes/)
    expect(() => resolveWithin('/etc/passwd', [base])).toThrow(/escapes/)
  })
})

describe('safeFileName', () => {
  it('accepts plain names and rejects separators and traversal', () => {
    expect(safeFileName('results-bench.json')).toBe('results-bench.json')
    expect(() => safeFileName('../x')).toThrow(/invalid/)
    expect(() => safeFileName('a/b')).toThrow(/invalid/)
    expect(() => safeFileName('a..b')).toThrow(/invalid/)
  })
})
