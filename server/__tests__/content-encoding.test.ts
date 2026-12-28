/**
 * @module server/__tests__/content-encoding
 */
import { describe, expect, it } from 'vitest'
import { negotiateEncoding } from '../content-encoding'

describe('negotiateEncoding', () => {
  it.each([
    [null, undefined],
    ['', undefined],
    ['identity', undefined],
    ['gzip', 'gzip'],
    ['br', 'br'],
    ['gzip, deflate, br, zstd', 'br'],
    ['br;q=0, gzip', 'gzip'],
    ['br;q=0, gzip;q=0', undefined],
    ['br;q=0.2, gzip;q=0.9', 'gzip'],
    ['*', 'br'],
    ['*;q=0', undefined],
    ['br;q=0, *', 'gzip'],
  ])('reads %s as %s', (header, expected) => {
    expect(negotiateEncoding(header)).toBe(expected)
  })
})
