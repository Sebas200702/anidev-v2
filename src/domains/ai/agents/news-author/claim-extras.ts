/**
 * The free fields of a claim line: `about=Foo;role=director`.
 *
 * @module domains/ai/agents/news-author/claim-extras
 */
const EXTRAS = ['about', 'role', 'artist', 'region', 'relation'] as const
export type Extra = (typeof EXTRAS)[number]

const MAX_VALUE = 120
/** Addresses, markup and Markdown: no value holds any. */
const UNSAFE = /https?:|www\.|@|[<>`{}[\]]|\*\*|__/i

export const isPlain = (text: string) =>
  text.length > 0 && text.length <= MAX_VALUE && !UNSAFE.test(text)

export const pairsOf = (field: string) =>
  field
    .split(';')
    .map((pair) => [
      pair.slice(0, pair.indexOf('=')).trim(),
      pair.slice(pair.indexOf('=') + 1).trim(),
    ])

/**
 * A key we do not know is ignored; a bad value of one we do is an error. Of a
 * key given twice the last one counts.
 */
export const extrasOf = (
  pairs: string[][]
): Partial<Record<Extra, string>> | null => {
  const known = pairs.filter(([key]) => EXTRAS.includes(key as Extra))
  return known.every(([, value]) => isPlain(value))
    ? Object.fromEntries(known)
    : null
}
