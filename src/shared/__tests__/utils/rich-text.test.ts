import { describe, expect, it } from 'vitest'
import {
  parseRichText,
  type RichBlock,
  type RichInline,
} from '@utils/rich-text'

const inlines = (source: string): RichInline[] =>
  parseRichText(source).flatMap((block) => block.children)

const nodeText = (node: RichInline): string => {
  if (node.type === 'text') return node.value
  return node.type === 'link' ? textOf(node.children) : '\n'
}

const textOf = (nodes: RichInline[]): string => nodes.map(nodeText).join('')

/** Every `<`, `>` and `&` must survive as literal text, never as markup. */
const allText = (blocks: RichBlock[]): string =>
  blocks.map((block) => textOf(block.children)).join('\n\n')

describe('parseRichText blocks', () => {
  it('returns no blocks for empty or blank input', () => {
    expect(parseRichText('')).toEqual([])
    expect(parseRichText('  \n \n')).toEqual([])
  })

  it('splits paragraphs on blank lines and keeps single newlines as breaks', () => {
    const blocks = parseRichText('one\ntwo\n\n\nthree')
    expect(blocks).toHaveLength(2)
    expect(blocks[0].children).toEqual([
      { type: 'text', value: 'one' },
      { type: 'break' },
      { type: 'text', value: 'two' },
    ])
    expect(blocks[1].children).toEqual([{ type: 'text', value: 'three' }])
  })

  it('treats CRLF like LF', () => {
    expect(parseRichText('a\r\n\r\nb')).toHaveLength(2)
  })
})

describe('parseRichText marks', () => {
  it('renders **bold**', () => {
    expect(inlines('**Height:** 167 cm')).toEqual([
      { type: 'text', value: 'Height:', bold: true },
      { type: 'text', value: ' 167 cm' },
    ])
  })

  it('renders *italic* and _italic_', () => {
    expect(inlines('a *b* c')).toEqual([
      { type: 'text', value: 'a ' },
      { type: 'text', value: 'b', italic: true },
      { type: 'text', value: ' c' },
    ])
    expect(inlines('a _b_ c')[1]).toEqual({
      type: 'text',
      value: 'b',
      italic: true,
    })
  })

  it('combines bold and italic', () => {
    expect(inlines('**a *b* c**')).toEqual([
      { type: 'text', value: 'a ', bold: true },
      { type: 'text', value: 'b', bold: true, italic: true },
      { type: 'text', value: ' c', bold: true },
    ])
  })

  it('leaves snake_case, math and lone markers as text', () => {
    expect(allText(parseRichText('snake_case_name'))).toBe('snake_case_name')
    expect(inlines('snake_case_name')).toHaveLength(1)
    expect(inlines('5 * 3 * 2')).toEqual([{ type: 'text', value: '5 * 3 * 2' }])
  })

  it.each(['**open', '*open', '_open', 'a ** b', '****', '**', '* *'])(
    'renders unclosed or empty markers as text: %s',
    (source) => {
      const nodes = inlines(source)
      expect(nodes.every((node) => node.type === 'text')).toBe(true)
      expect(
        nodes.every(
          (node) => node.type === 'text' && !node.bold && !node.italic
        )
      ).toBe(true)
      expect(textOf(nodes)).toBe(source)
    }
  )

  it('does not cross paragraphs', () => {
    expect(
      inlines('**a\n\nb**').some((node) => node.type === 'text' && node.bold)
    ).toBe(false)
  })

  it('drops ~!spoiler!~ fragments', () => {
    expect(textOf(inlines('before ~!secret!~ after'))).toBe('before  after')
  })
})

describe('parseRichText links', () => {
  it('parses [text](https://...) into an external link', () => {
    expect(
      inlines('see [Nendou](https://anilist.co/character/90108) now')
    ).toEqual([
      { type: 'text', value: 'see ' },
      {
        type: 'link',
        href: 'https://anilist.co/character/90108',
        internal: false,
        children: [{ type: 'text', value: 'Nendou' }],
      },
      { type: 'text', value: ' now' },
    ])
  })

  it('keeps marks inside the link text', () => {
    const [link] = inlines('[**bold** name](https://example.com/a)')
    expect(link).toMatchObject({
      type: 'link',
      children: [
        { type: 'text', value: 'bold', bold: true },
        { type: 'text', value: ' name' },
      ],
    })
  })

  it('accepts internal relative links', () => {
    expect(inlines('[x](/anime/1/foo)')[0]).toMatchObject({
      type: 'link',
      href: '/anime/1/foo',
      internal: true,
    })
  })

  it('supports balanced brackets and parentheses', () => {
    expect(inlines('[a [b] c](https://example.com/w_(x))')[0]).toMatchObject({
      type: 'link',
      href: 'https://example.com/w_(x)',
      children: [{ type: 'text', value: 'a [b] c' }],
    })
  })

  it.each([
    '[x](javascript:alert(1))',
    '[x](JaVaScRiPt:alert(1))',
    '[x](java\tscript:alert(1))',
    '[x]( javascript:alert(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)',
    '[x](vbscript:msgbox(1))',
    '[x](//evil.example.com)',
    '[x](\\\\evil.example.com)',
    '[x](ftp://example.com/file)',
    '[x](mailto:a@b.co)',
    '[x]()',
    '[](https://example.com)',
  ])('renders an unsafe or empty link as plain text: %s', (source) => {
    const nodes = inlines(source)
    expect(nodes.some((node) => node.type === 'link')).toBe(false)
    expect(textOf(nodes)).toContain('x')
  })

  it('never nests a link in a link', () => {
    const [outer] = inlines('[a [b](https://b.test) c](https://a.test)')
    expect(outer.type).toBe('link')
    if (outer.type === 'link') {
      expect(outer.children.every((node) => node.type === 'text')).toBe(true)
    }
  })

  it('renders an unclosed link as text', () => {
    expect(textOf(inlines('[a](https://example.com'))).toBe(
      '[a](https://example.com'
    )
    expect(textOf(inlines('[a] (https://example.com)'))).toBe(
      '[a] (https://example.com)'
    )
  })
})

describe('parseRichText XSS', () => {
  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '<a href="javascript:alert(1)">x</a>',
    '<svg/onload=alert(1)>',
    '"><script>alert(1)</script>',
    '&lt;script&gt;',
  ])('keeps HTML as literal text: %s', (source) => {
    const nodes = inlines(source)
    expect(nodes.every((node) => node.type === 'text')).toBe(true)
    expect(textOf(nodes)).toBe(source)
  })

  it('keeps HTML inside bold and link text as text', () => {
    const [bold] = inlines('**<img onerror=alert(1)>**')
    expect(bold).toEqual({
      type: 'text',
      value: '<img onerror=alert(1)>',
      bold: true,
    })
    const [link] = inlines('[<script>](https://example.com/"onmouseover="x)')
    expect(link).toMatchObject({ type: 'link' })
    if (link.type === 'link') {
      expect(textOf(link.children)).toBe('<script>')
      expect(link.href).not.toContain('"')
    }
  })

  it('percent-encodes quotes and angle brackets of a link href', () => {
    const [link] = inlines('[x](https://example.com/a"b<c>)')
    expect(link).toMatchObject({ type: 'link' })
    if (link.type === 'link')
      expect(link.href).toBe('https://example.com/a%22b%3Cc%3E')
  })

  it('stays linear on pathological input', () => {
    const started = performance.now()
    parseRichText('*a '.repeat(15000))
    parseRichText('[a'.repeat(15000))
    parseRichText('**_'.repeat(15000))
    parseRichText(`${'['.repeat(20000)}](https://a.test)`)
    expect(performance.now() - started).toBeLessThan(1500)
  })
})
