/**
 * Who voices whom, against the pages. Pure.
 *
 * @module domains/news/utils/fact-slips/cast
 */
const WORD = String.raw`\p{Lu}[\p{L}'’-]*`
/** `Naoya Fukushi as Jaraza`: two or three words, then the role. */
const PAIR = new RegExp(
  `(${WORD}(?: ${WORD}){1,2}) as (${WORD}(?:[ /]${WORD}){0,3})`,
  'gu'
)

/** Without macrons, which pages write or leave. */
const keyOf = (name: string) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Takes a pair out of its list, which keeps its `and`. */
const without = (text: string, pair: string) => {
  const last = ` and ${pair}`
  if (!text.includes(last)) return text.replace(`${pair}, `, '')
  // A list may set a comma before its `and`.
  const oxford = `, and ${pair}`
  const [before, after] = text.split(text.includes(oxford) ? oxford : last)
  const comma = before.lastIndexOf(', ')
  if (comma < 0) return before + after
  return `${before.slice(0, comma)} and ${before.slice(comma + 2)}${after}`
}

/** Drops whoever is given a role the pages give only to somebody else. */
export const rightCast = (text: string, pages: readonly string[]): string => {
  const voices = new Map<string, Set<string>>()
  for (const page of pages) {
    for (const [, name, role] of page.matchAll(PAIR)) {
      const known = voices.get(keyOf(role)) ?? new Set()
      voices.set(keyOf(role), known.add(keyOf(name)))
    }
  }
  return [...text.matchAll(PAIR)].reduce((said, [pair, name, role]) => {
    const known = voices.get(keyOf(role))
    return known && !known.has(keyOf(name)) ? without(said, pair) : said
  }, text)
}
