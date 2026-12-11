/**
 * @module domains/user/__tests__/services/slug
 */
import { describe, expect, it } from 'vitest'
import { slugify } from '@user/services/system-playlists/slug'

describe('slugify', () => {
  it.each([
    ['Slice of Life', 'slice-of-life'],
    ['  Slice   of  Life  ', 'slice-of-life'],
    ['Café Ñandú', 'cafe-n-andu'],
    ['Sci-Fi!!!', 'sci-fi'],
    ['---a---b---', 'a-b'],
    ['!!!hello???', 'hello'],
    ['a_b.c/d', 'a-b-c-d'],
    ['', ''],
    ['!!!', ''],
    ['日本語', ''],
  ])('%j -> %j', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })
})
