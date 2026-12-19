import { describe, expect, it } from 'vitest'
import {
  prettyJson,
  tokenizeJson,
  truncateJson,
} from '@shared/content/api-docs/json-tokens'

const joined = (text: string) =>
  tokenizeJson(text)
    .map((token) => token.text)
    .join('')

describe('tokenizeJson', () => {
  it('classifies keys, strings, numbers, literals and punctuation', () => {
    const tokens = tokenizeJson('{"a": "b", "c": [1, -2.5e3, true, null]}')
    const kinds = tokens
      .filter((token) => token.kind !== 'space')
      .map((token) => [token.kind, token.text])
    expect(kinds).toEqual([
      ['punct', '{'],
      ['key', '"a"'],
      ['punct', ':'],
      ['string', '"b"'],
      ['punct', ','],
      ['key', '"c"'],
      ['punct', ':'],
      ['punct', '['],
      ['number', '1'],
      ['punct', ','],
      ['number', '-2.5e3'],
      ['punct', ','],
      ['boolean', 'true'],
      ['punct', ','],
      ['null', 'null'],
      ['punct', ']'],
      ['punct', '}'],
    ])
  })

  it('is lossless, including escapes and whitespace', () => {
    const text = '{\n  "q": "say \\"hi\\"",\n  "n": 0\n}'
    expect(joined(text)).toBe(text)
  })

  it('never throws on text that is not JSON', () => {
    const text = '<html>oops'
    expect(joined(text)).toBe(text)
  })

  it('keeps a trailing ellipsis marker readable', () => {
    expect(joined('[1, "…"]')).toBe('[1, "…"]')
  })
})

describe('truncateJson', () => {
  it('cuts long arrays and marks the cut', () => {
    expect(truncateJson([1, 2, 3, 4], 2)).toEqual([1, 2, '… 2 more'])
  })

  it('recurses into objects and nested arrays', () => {
    expect(truncateJson({ a: { b: [1, 2, 3] } }, 1)).toEqual({
      a: { b: [1, '… 2 more'] },
    })
  })

  it('leaves short arrays and scalars alone', () => {
    expect(truncateJson({ a: [1], b: 'x', c: null }, 2)).toEqual({
      a: [1],
      b: 'x',
      c: null,
    })
  })

  it('shortens very long strings', () => {
    const cut = truncateJson('x'.repeat(500), 2, 40) as string
    expect(cut.length).toBeLessThanOrEqual(41)
    expect(cut.endsWith('…')).toBe(true)
  })
})

describe('prettyJson', () => {
  it('indents with two spaces', () => {
    expect(prettyJson({ a: [1] })).toBe('{\n  "a": [\n    1\n  ]\n}')
  })
})
