/**
 * JSON highlighter tokenizer against fixed token tables, plus adversarial
 * inputs that must stay linear.
 *
 * @module shared/__tests__/content/json-tokens
 */
import { describe, expect, it } from 'vitest'
import {
  tokenizeJson,
  type JsonToken,
} from '@shared/content/api-docs/json-tokens'

const CASES: Array<[string, JsonToken[]]> = [
  ['', []],
  [
    '{"a": 1, "b" : [true, false, null]}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'number', text: '1' },
      { kind: 'punct', text: ',' },
      { kind: 'space', text: ' ' },
      { kind: 'key', text: '"b"' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: '[' },
      { kind: 'boolean', text: 'true' },
      { kind: 'punct', text: ',' },
      { kind: 'space', text: ' ' },
      { kind: 'boolean', text: 'false' },
      { kind: 'punct', text: ',' },
      { kind: 'space', text: ' ' },
      { kind: 'null', text: 'null' },
      { kind: 'punct', text: ']' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '"unterminated',
    [
      { kind: 'other', text: '"' },
      { kind: 'other', text: 'unterminated' },
    ],
  ],
  [
    '{"a"  :\n"b"}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'space', text: '  ' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: '\n' },
      { kind: 'string', text: '"b"' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '-1.5e+10 -x 1.2.3 truex nullable null',
    [
      { kind: 'number', text: '-1.5e+10' },
      { kind: 'space', text: ' ' },
      { kind: 'other', text: '-x' },
      { kind: 'space', text: ' ' },
      { kind: 'number', text: '1.2' },
      { kind: 'other', text: '.3' },
      { kind: 'space', text: ' ' },
      { kind: 'other', text: 'truex' },
      { kind: 'space', text: ' ' },
      { kind: 'other', text: 'nullable' },
      { kind: 'space', text: ' ' },
      { kind: 'null', text: 'null' },
    ],
  ],
  [
    'foo: "bar" \\ ~ {,}',
    [
      { kind: 'other', text: 'foo' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'string', text: '"bar"' },
      { kind: 'space', text: ' ' },
      { kind: 'other', text: '\\' },
      { kind: 'space', text: ' ' },
      { kind: 'other', text: '~' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: '{' },
      { kind: 'punct', text: ',' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '"esc \\" q" : "x"',
    [
      { kind: 'key', text: '"esc \\" q"' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'string', text: '"x"' },
    ],
  ],
  [
    '"a":',
    [
      { kind: 'key', text: '"a"' },
      { kind: 'punct', text: ':' },
    ],
  ],
  [
    '{"c": "x\\"y"}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"c"' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'string', text: '"x\\"y"' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '{"a" : 1}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'number', text: '1' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '{"a"\n\t: 1}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'space', text: '\n\t' },
      { kind: 'punct', text: ':' },
      { kind: 'space', text: ' ' },
      { kind: 'number', text: '1' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '{"a":1}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"a"' },
      { kind: 'punct', text: ':' },
      { kind: 'number', text: '1' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '"a\\',
    [
      { kind: 'other', text: '"' },
      { kind: 'other', text: 'a\\' },
    ],
  ],
  [
    '"a" "b"',
    [
      { kind: 'string', text: '"a"' },
      { kind: 'space', text: ' ' },
      { kind: 'string', text: '"b"' },
    ],
  ],
  [
    '"a" :',
    [
      { kind: 'key', text: '"a"' },
      { kind: 'space', text: ' ' },
      { kind: 'punct', text: ':' },
    ],
  ],
  ['-', [{ kind: 'other', text: '-' }]],
  ['-1.5e+10', [{ kind: 'number', text: '-1.5e+10' }]],
  [
    '1.',
    [
      { kind: 'number', text: '1' },
      { kind: 'other', text: '.' },
    ],
  ],
  [
    '1e',
    [
      { kind: 'number', text: '1' },
      { kind: 'other', text: 'e' },
    ],
  ],
  ['01', [{ kind: 'number', text: '01' }]],
  ['truefalse', [{ kind: 'other', text: 'truefalse' }]],
  ['nullx', [{ kind: 'other', text: 'nullx' }]],
  ['xnull', [{ kind: 'other', text: 'xnull' }]],
  ['true1', [{ kind: 'other', text: 'true1' }]],
  ['_true_', [{ kind: 'other', text: '_true_' }]],
  ['NaN', [{ kind: 'other', text: 'NaN' }]],
  [
    '{"k":undefined}',
    [
      { kind: 'punct', text: '{' },
      { kind: 'key', text: '"k"' },
      { kind: 'punct', text: ':' },
      { kind: 'other', text: 'undefined' },
      { kind: 'punct', text: '}' },
    ],
  ],
  [
    '\u00e9"\u65e5"',
    [
      { kind: 'other', text: 'é' },
      { kind: 'string', text: '"日"' },
    ],
  ],
  ['"\\u00e9"', [{ kind: 'string', text: '"\\u00e9"' }]],
  ['\u2028\u00a0', [{ kind: 'space', text: '  ' }]],
]

describe('tokenizeJson', () => {
  it.each(CASES.map(([text, tokens]) => [text.slice(0, 40), text, tokens]))(
    'tokenizes %j',
    (_label, text, tokens) => {
      expect(tokenizeJson(text as string)).toEqual(tokens)
    }
  )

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
