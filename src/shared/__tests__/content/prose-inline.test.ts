/**
 * Inline prose parser: links, code and strong spans against fixed token
 * tables, plus adversarial inputs that must stay linear.
 *
 * @module shared/__tests__/content/prose-inline
 */
import { describe, expect, it } from 'vitest'
import { parseInline, type InlineToken } from '@shared/components/prose/inline'

const CASES: Array<[string, InlineToken[]]> = [
  ['', []],
  ['plain', [{ kind: 'text', value: 'plain' }]],
  [
    'See [GitHub](https://github.com) now',
    [
      { kind: 'text', value: 'See ' },
      { kind: 'link', value: 'GitHub', href: 'https://github.com' },
      { kind: 'text', value: ' now' },
    ],
  ],
  [
    '[a](b) `c` **d**',
    [
      { kind: 'link', value: 'a', href: 'b' },
      { kind: 'text', value: ' ' },
      { kind: 'code', value: 'c' },
      { kind: 'text', value: ' ' },
      { kind: 'strong', value: 'd' },
    ],
  ],
  [
    '[](x) [a]() [a](b c) [a](b',
    [{ kind: 'text', value: '[](x) [a]() [a](b c) [a](b' }],
  ],
  [
    '[[a]](b) [a [b](c)',
    [
      { kind: 'text', value: '[[a]](b) ' },
      { kind: 'link', value: 'a [b', href: 'c' },
    ],
  ],
  [
    '`` `a` `unclosed',
    [
      { kind: 'text', value: '`' },
      { kind: 'code', value: ' ' },
      { kind: 'text', value: 'a' },
      { kind: 'code', value: ' ' },
      { kind: 'text', value: 'unclosed' },
    ],
  ],
  [
    '**a*b** ***x*** **',
    [
      { kind: 'text', value: '**a*b' },
      { kind: 'strong', value: ' ' },
      { kind: 'text', value: '*x*' },
      { kind: 'strong', value: ' ' },
    ],
  ],
  [
    '*a* ** ** **a**b**',
    [
      { kind: 'text', value: '*a* ' },
      { kind: 'strong', value: ' ' },
      { kind: 'text', value: ' ' },
      { kind: 'strong', value: 'a' },
      { kind: 'text', value: 'b**' },
    ],
  ],
  [
    '[a](b)(c) ]](',
    [
      { kind: 'link', value: 'a', href: 'b' },
      { kind: 'text', value: '(c) ]](' },
    ],
  ],
  ['[a](b)', [{ kind: 'link', value: 'a', href: 'b' }]],
  ['[a](b c)', [{ kind: 'text', value: '[a](b c)' }]],
  ['[a]( b)', [{ kind: 'text', value: '[a]( b)' }]],
  ['[a]()', [{ kind: 'text', value: '[a]()' }]],
  ['[](b)', [{ kind: 'text', value: '[](b)' }]],
  ['[[a](b)', [{ kind: 'link', value: '[a', href: 'b' }]],
  ['[a]](b)', [{ kind: 'text', value: '[a]](b)' }]],
  [
    '[a](b))',
    [
      { kind: 'link', value: 'a', href: 'b' },
      { kind: 'text', value: ')' },
    ],
  ],
  ['[a](b', [{ kind: 'text', value: '[a](b' }]],
  ['[a]', [{ kind: 'text', value: '[a]' }]],
  ['[a] (b)', [{ kind: 'text', value: '[a] (b)' }]],
  ['[a\nb](c)', [{ kind: 'link', value: 'a\nb', href: 'c' }]],
  [
    '[a](javascript:alert(1))',
    [
      { kind: 'link', value: 'a', href: 'javascript:alert(1' },
      { kind: 'text', value: ')' },
    ],
  ],
  [
    '[a](javascript:alert`1`)',
    [{ kind: 'link', value: 'a', href: 'javascript:alert`1`' }],
  ],
  [
    '[<img src=x onerror=alert(1)>](https://x.y)',
    [
      {
        kind: 'link',
        value: '<img src=x onerror=alert(1)>',
        href: 'https://x.y',
      },
    ],
  ],
  ['[a](<script>)', [{ kind: 'link', value: 'a', href: '<script>' }]],
  ['`code`', [{ kind: 'code', value: 'code' }]],
  ['``', [{ kind: 'text', value: '``' }]],
  ['`', [{ kind: 'text', value: '`' }]],
  ['`a', [{ kind: 'text', value: '`a' }]],
  [
    '`a``b`',
    [
      { kind: 'code', value: 'a' },
      { kind: 'code', value: 'b' },
    ],
  ],
  [
    '``a``',
    [
      { kind: 'text', value: '`' },
      { kind: 'code', value: 'a' },
      { kind: 'text', value: '`' },
    ],
  ],
  ['**b**', [{ kind: 'strong', value: 'b' }]],
  ['****', [{ kind: 'text', value: '****' }]],
  ['***', [{ kind: 'text', value: '***' }]],
  [
    '***a**',
    [
      { kind: 'text', value: '*' },
      { kind: 'strong', value: 'a' },
    ],
  ],
  [
    '**a***',
    [
      { kind: 'strong', value: 'a' },
      { kind: 'text', value: '*' },
    ],
  ],
  ['**a*b**', [{ kind: 'text', value: '**a*b**' }]],
  ['**a', [{ kind: 'text', value: '**a' }]],
  ['*a*', [{ kind: 'text', value: '*a*' }]],
  ['**`c`**', [{ kind: 'strong', value: '`c`' }]],
  ['`**c**`', [{ kind: 'code', value: '**c**' }]],
  ['[**a**](b)', [{ kind: 'link', value: '**a**', href: 'b' }]],
  ['[`a`](b)', [{ kind: 'link', value: '`a`', href: 'b' }]],
  ['**[a](b)**', [{ kind: 'strong', value: '[a](b)' }]],
  [
    '**a **b** c**',
    [
      { kind: 'strong', value: 'a ' },
      { kind: 'text', value: 'b' },
      { kind: 'strong', value: ' c' },
    ],
  ],
  [
    '[a](b)[c](d)`e`**f**',
    [
      { kind: 'link', value: 'a', href: 'b' },
      { kind: 'link', value: 'c', href: 'd' },
      { kind: 'code', value: 'e' },
      { kind: 'strong', value: 'f' },
    ],
  ],
  [
    '\u00e9[\u65e5](\u672c)',
    [
      { kind: 'text', value: 'é' },
      { kind: 'link', value: '日', href: '本' },
    ],
  ],
]

describe('parseInline', () => {
  it.each(CASES.map(([text, tokens]) => [text.slice(0, 40), text, tokens]))(
    'tokenizes %j',
    (_label, text, tokens) => {
      expect(parseInline(text as string)).toEqual(tokens)
    }
  )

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
