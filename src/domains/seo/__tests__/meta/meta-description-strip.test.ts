import { describe, expect, it } from 'vitest'
import {
  stripTags,
  trimTrailingSeparators,
  unwrapMarkdownLinks,
} from '@seo/utils/meta-description/strip'

describe('meta description strippers', () => {
  it.each([
    ['', ''],
    ['plain', 'plain'],
    ['<p>a</p>', ' a '],
    ['a < b', 'a < b'],
    ['a<b<c>d', 'a d'],
    ['<a><b>x', '  x'],
    ['<<>>', ' >'],
    ['x<>y', 'x y'],
    ['unclosed <b', 'unclosed <b'],
  ])('stripTags replaces each tag with a space: %j', (input, expected) => {
    expect(stripTags(input, ' ')).toBe(expected)
  })

  it.each([
    ['', ''],
    ['[a](b)', 'a'],
    ['x [a](b) y [c](d) z', 'x a y c z'],
    ['[](b)', '[](b)'],
    ['[a]b', '[a]b'],
    ['[a](b', '[a](b'],
    ['[[a]](b)', '[[a]](b)'],
    ['[a [b](c)', 'a [b'],
    ['[a] [b](c)', '[a] b'],
    ['[a](b) [c]', 'a [c]'],
    ['[[[[', '[[[['],
  ])('unwrapMarkdownLinks keeps the link label: %j', (input, expected) => {
    expect(unwrapMarkdownLinks(input)).toBe(expected)
  })

  it.each([
    ['', ''],
    ['abc', 'abc'],
    ['abc, ', 'abc'],
    ['abc;:.-–— ', 'abc'],
    ['...', ''],
    [' a . b ,', ' a . b'],
  ])(
    'trimTrailingSeparators drops trailing separators: %j',
    (input, expected) => {
      expect(trimTrailingSeparators(input)).toBe(expected)
    }
  )
})
