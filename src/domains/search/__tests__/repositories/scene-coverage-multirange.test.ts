/**
 * Tests for the `int4multirange` text parser (S29).
 *
 * @module domains/search/__tests__/repositories/scene-coverage-multirange
 */
import { describe, expect, it } from 'vitest'
import { parseMultirange } from '@search/repositories/scene-coverage/multirange'

describe('parseMultirange', () => {
  it('parses canonical multiranges', () => {
    expect(parseMultirange('{[0,1000),[2000,3000)}')).toEqual([
      { startMs: 0, endMs: 1000 },
      { startMs: 2000, endMs: 3000 },
    ])
  })
  it('gives [] for empty, null or malformed input', () => {
    expect(parseMultirange('{}')).toEqual([])
    expect(parseMultirange(null)).toEqual([])
    expect(parseMultirange('nope')).toEqual([])
  })
})
