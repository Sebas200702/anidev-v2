/**
 * JSON highlighter tokenizer against fixed token tables, plus adversarial
 * inputs that must stay linear.
 *
 * @module shared/__tests__/content/json-tokens
 */
import { describe, expect, it } from 'vitest'
import { tokenizeJson } from '@shared/content/api-docs/json-tokens'
import { zipTokens } from '@/test-utils/token-table'

/** Input, space-separated expected kinds, expected token texts. */
type Row = [input: string, kinds: string, texts: string[]]

const CASES: Row[] = [
  ['', '', []],
  [
    '{"a": 1, "b" : [true, false, null]}',
    'punct key punct space number punct space key space punct space punct boolean punct space boolean punct space null punct punct',
    [
      '{',
      '"a"',
      ':',
      ' ',
      '1',
      ',',
      ' ',
      '"b"',
      ' ',
      ':',
      ' ',
      '[',
      'true',
      ',',
      ' ',
      'false',
      ',',
      ' ',
      'null',
      ']',
      '}',
    ],
  ],
  ['"unterminated', 'other other', ['"', 'unterminated']],
  [
    '{"a"  :\n"b"}',
    'punct key space punct space string punct',
    ['{', '"a"', '  ', ':', '\n', '"b"', '}'],
  ],
  [
    '-1.5e+10 -x 1.2.3 truex nullable null',
    'number space other space number other space other space other space null',
    [
      '-1.5e+10',
      ' ',
      '-x',
      ' ',
      '1.2',
      '.3',
      ' ',
      'truex',
      ' ',
      'nullable',
      ' ',
      'null',
    ],
  ],
  [
    'foo: "bar" \\ ~ {,}',
    'other punct space string space other space other space punct punct punct',
    ['foo', ':', ' ', '"bar"', ' ', '\\', ' ', '~', ' ', '{', ',', '}'],
  ],
  [
    '"esc \\" q" : "x"',
    'key space punct space string',
    ['"esc \\" q"', ' ', ':', ' ', '"x"'],
  ],
  ['"a":', 'key punct', ['"a"', ':']],
  [
    '{"c": "x\\"y"}',
    'punct key punct space string punct',
    ['{', '"c"', ':', ' ', '"x\\"y"', '}'],
  ],
  [
    '{"a" : 1}',
    'punct key space punct space number punct',
    ['{', '"a"', ' ', ':', ' ', '1', '}'],
  ],
  [
    '{"a"\n\t: 1}',
    'punct key space punct space number punct',
    ['{', '"a"', '\n\t', ':', ' ', '1', '}'],
  ],
  ['{"a":1}', 'punct key punct number punct', ['{', '"a"', ':', '1', '}']],
  ['"a\\', 'other other', ['"', 'a\\']],
  ['"a" "b"', 'string space string', ['"a"', ' ', '"b"']],
  ['"a" :', 'key space punct', ['"a"', ' ', ':']],
  ['-1.5e+10', 'number', ['-1.5e+10']],
  ['1.', 'number other', ['1', '.']],
  ['1e', 'number other', ['1', 'e']],
  ['01', 'number', ['01']],
  [
    '{"k":undefined}',
    'punct key punct other punct',
    ['{', '"k"', ':', 'undefined', '}'],
  ],
  ['é"日"', 'other string', ['é', '"日"']],
  ['"\\u00e9"', 'string', ['"\\u00e9"']],
  ['\u2028\u00a0', 'space', ['\u2028\u00a0']],
]

/** Inputs that are one unrecognised run, so they come back as a single `other` token. */
const SINGLE_OTHER = [
  '-',
  'truefalse',
  'nullx',
  'xnull',
  'true1',
  '_true_',
  'NaN',
]

describe('tokenizeJson', () => {
  it.each(SINGLE_OTHER)('keeps %j as one plain token', (input) => {
    expect(tokenizeJson(input)).toEqual([{ kind: 'other', text: input }])
  })

  it.each(CASES)('tokenizes %j', (input, kinds, texts) => {
    expect(tokenizeJson(input)).toEqual(zipTokens(kinds, texts, 'text'))
  })

  it('keeps an unterminated string as two plain tokens', () => {
    expect(tokenizeJson(`"${'a'.repeat(50_000)}`)).toEqual([
      { kind: 'other', text: '"' },
      { kind: 'other', text: 'a'.repeat(50_000) },
    ])
    expect(tokenizeJson(`"${'\\'.repeat(50_001)}`)).toEqual([
      { kind: 'other', text: '"' },
      { kind: 'other', text: '\\'.repeat(50_001) },
    ])
  })

  it('pairs a long run of quotes into empty strings', () => {
    const tokens = tokenizeJson('"'.repeat(10_001))
    expect(tokens).toHaveLength(5001)
    expect(tokens.slice(0, 5000).every((t) => t.text === '""')).toBe(true)
    expect(tokens[5000]).toEqual({ kind: 'other', text: '"' })
  })
})
