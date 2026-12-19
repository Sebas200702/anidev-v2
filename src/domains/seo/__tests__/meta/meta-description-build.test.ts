/**
 * `buildMetaDescription` cleaning and truncation against fixed expectations,
 * including adversarial inputs that must stay linear.
 *
 * @module domains/seo/__tests__/meta/meta-description-build
 */
import { describe, expect, it } from 'vitest'
import { buildMetaDescription } from '@seo/utils/meta-description'

const FALLBACK = 'Fallback [f](u) <i>text</i>'
const FALLBACK_CLEAN = 'Fallback f text'

describe('buildMetaDescription cleaning', () => {
  it.each([
    ['', 'Fallback f text'],
    ['No synopsis available.', 'Fallback f text'],
    ['<p>A crew &amp; more</p>', 'A crew & more'],
    ['<', '<'],
    ['<a', '<a'],
    ['a<b>c<d', 'a c<d'],
    ['< >x', 'x'],
    ['<<>>', '>'],
    ['<a\n>b', 'b'],
    ['[a](b)', 'a'],
    ['[a](b', '[a](b'],
    ['[a]', '[a]'],
    ['[](b)', '[](b)'],
    ['[[a](b)', '[a'],
    ['[a](b)(c)', 'a(c)'],
    ['[a]](b)', '[a]](b)'],
    ['[a](b))', 'a)'],
    ['[a\nb](c)', 'a b'],
    ['[Written by MAL Rewrite] text', 'text'],
    ['(Source: x) text [x](y)', 'text x'],
    ['<b>[a</b>](b)', 'a'],
    ['&lt;b&gt;[a](b)', '<b>a'],
    ['&lt;script&gt;', '<script>'],
    ['**bold** __under__ **a', 'bold under **a'],
    [
      'word, word; word: word. word - word \u2013 word \u2014',
      'word, word; word: word. word - word – word —',
    ],
  ])('cleans %j', (text, expected) => {
    expect(buildMetaDescription(text, FALLBACK)).toBe(expected)
  })

  it('falls back when the text is empty or unusable', () => {
    expect(buildMetaDescription(null, FALLBACK)).toBe(FALLBACK_CLEAN)
    expect(buildMetaDescription(undefined, FALLBACK)).toBe(FALLBACK_CLEAN)
  })
})

describe('buildMetaDescription truncation and adversarial input', () => {
  const build = (text: string) => buildMetaDescription(text, FALLBACK)

  it('cuts at the last word boundary within 155 characters', () => {
    const out = build(`${'word '.repeat(60)}end`)
    expect(out).toBe(`${'word '.repeat(31).trim()}…`)
  })

  it('hard-cuts a single long word at 154 characters', () => {
    expect(build('a'.repeat(300))).toBe(`${'a'.repeat(154)}…`)
  })

  it('trims separators exposed by the cut', () => {
    expect(build(`${'x'.repeat(150)} ,;:.-–—   ${'y'.repeat(30)}`)).toBe(
      `${'x'.repeat(150)}…`
    )
    expect(build(`${'x'.repeat(153)}.-.-.-`)).toBe(`${'x'.repeat(153)}…`)
    expect(build(`${'x'.repeat(100)} ${'.'.repeat(200)}`)).toBe(
      `${'x'.repeat(100)}…`
    )
  })

  it('stays linear on repeated openers and separators', () => {
    expect(build('['.repeat(20_000))).toBe(`${'['.repeat(154)}…`)
    expect(build('<'.repeat(20_000))).toBe(`${'<'.repeat(154)}…`)
    expect(build(`${'[a'.repeat(10_000)}](b)`)).toBe(`${'a['.repeat(77)}…`)
    expect(build('.'.repeat(50_000))).toBe('…')
  })
})
