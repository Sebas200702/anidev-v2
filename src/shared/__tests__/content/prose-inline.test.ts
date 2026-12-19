/**
 * Inline prose parser: links, code and strong spans against fixed token
 * tables, plus adversarial inputs that must stay linear.
 *
 * @module shared/__tests__/content/prose-inline
 */
import { describe, expect, it } from 'vitest'
import { parseInline } from '@shared/components/prose/inline'
import { zipTokens } from '@/test-utils/token-table'

/** Input, space-separated expected kinds, token values, hrefs of the links. */
type Row = [input: string, kinds: string, values: string[], hrefs?: string[]]

const CASES: Row[] = [
  ['', '', []],
  [
    'See [GitHub](https://github.com) now',
    'text link text',
    ['See ', 'GitHub', ' now'],
    ['https://github.com'],
  ],
  [
    '[a](b) `c` **d**',
    'link text code text strong',
    ['a', ' ', 'c', ' ', 'd'],
    ['b'],
  ],
  ['[[a]](b) [a [b](c)', 'text link', ['[[a]](b) ', 'a [b'], ['c']],
  [
    '`` `a` `unclosed',
    'text code text code text',
    ['`', ' ', 'a', ' ', 'unclosed'],
  ],
  ['**a*b** ***x*** **', 'text strong text strong', ['**a*b', ' ', '*x*', ' ']],
  [
    '*a* ** ** **a**b**',
    'text strong text strong text',
    ['*a* ', ' ', ' ', 'a', 'b**'],
  ],
  ['[a](b)(c) ]](', 'link text', ['a', '(c) ]]('], ['b']],
  ['[a](b)', 'link', ['a'], ['b']],
  ['[[a](b)', 'link', ['[a'], ['b']],
  ['[a](b))', 'link text', ['a', ')'], ['b']],
  ['[a\nb](c)', 'link', ['a\nb'], ['c']],
  ['[a](javascript:alert(1))', 'link text', ['a', ')'], ['javascript:alert(1']],
  ['[a](javascript:alert`1`)', 'link', ['a'], ['javascript:alert`1`']],
  [
    '[<img src=x onerror=alert(1)>](https://x.y)',
    'link',
    ['<img src=x onerror=alert(1)>'],
    ['https://x.y'],
  ],
  ['[a](<script>)', 'link', ['a'], ['<script>']],
  ['`code`', 'code', ['code']],
  ['`a``b`', 'code code', ['a', 'b']],
  ['``a``', 'text code text', ['`', 'a', '`']],
  ['**b**', 'strong', ['b']],
  ['***a**', 'text strong', ['*', 'a']],
  ['**a***', 'strong text', ['a', '*']],
  ['**`c`**', 'strong', ['`c`']],
  ['`**c**`', 'code', ['**c**']],
  ['[**a**](b)', 'link', ['**a**'], ['b']],
  ['[`a`](b)', 'link', ['`a`'], ['b']],
  ['**[a](b)**', 'strong', ['[a](b)']],
  ['**a **b** c**', 'strong text strong', ['a ', 'b', ' c']],
  [
    '[a](b)[c](d)`e`**f**',
    'link link code strong',
    ['a', 'c', 'e', 'f'],
    ['b', 'd'],
  ],
  ['é[日](本)', 'text link', ['é', '日'], ['本']],
]

/** Inputs with no markup, so they come back as one `text` token. */
const SINGLE_TEXT = [
  'plain',
  '[](x) [a]() [a](b c) [a](b',
  '[a](b c)',
  '[a]( b)',
  '[a]()',
  '[](b)',
  '[a]](b)',
  '[a](b',
  '[a]',
  '[a] (b)',
  '``',
  '`',
  '`a',
  '****',
  '***',
  '**a*b**',
  '**a',
  '*a*',
]

describe('parseInline', () => {
  it.each(SINGLE_TEXT)('keeps %j as one text token', (input) => {
    expect(parseInline(input)).toEqual([{ kind: 'text', value: input }])
  })

  it.each(CASES)('tokenizes %j', (input, kinds, values, hrefs) => {
    expect(parseInline(input)).toEqual(zipTokens(kinds, values, 'value', hrefs))
  })

  it('keeps long runs of openers as plain text', () => {
    const opener = `[${'['.repeat(20_000)}`
    expect(parseInline(opener)).toEqual([{ kind: 'text', value: opener }])
    const ticks = '`'.repeat(20_001)
    expect(parseInline(ticks)).toEqual([{ kind: 'text', value: ticks }])
    const stars = '**'.repeat(10_000)
    expect(parseInline(stars)).toEqual([{ kind: 'text', value: stars }])
    const open = `[a](${'b'.repeat(50_000)}`
    expect(parseInline(open)).toEqual([{ kind: 'text', value: open }])
  })

  it('links the innermost label after a long run of openers', () => {
    expect(parseInline(`${'['.repeat(20_000)}a](b)`)).toEqual([
      { kind: 'link', value: `${'['.repeat(19_999)}a`, href: 'b' },
    ])
  })
})
