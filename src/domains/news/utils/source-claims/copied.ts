/**
 * A draft may not repeat its source: names, titles and dates apart, no eight
 * words in a row are the same.
 *
 * @module domains/news/utils/source-claims/copied
 */
import { withoutCredits } from './credit-lines'
import { wordsOf } from './words'

const RUN = 8

const runsOf = (words: string[]) =>
  words.slice(RUN - 1).map((_, at) => words.slice(at, at + RUN).join(' '))

/**
 * A title of a work: capitals with `of`, `and`, `the`, `no` or a colon among
 * them. A page's headline in title case holds none of those.
 */
const TITLE =
  /\p{Lu}[\p{L}\p{N}'’-]*(?:(?:: | )(?:(?:of|and|the|no) )*[\p{Lu}\p{N}][\p{L}\p{N}'’-]*){2,}/gu
const JOINED = /: | (?:of|and|the|no) /

const titlesIn = (paragraph: string) =>
  (paragraph.match(TITLE) ?? []).filter(
    (found) => JOINED.test(found) && found !== paragraph.trim()
  )

/** "Shueisha's Jump GIGA", "December 2020": nobody says them otherwise. */
const FIXED = new RegExp(
  [
    String.raw`(?:\p{Lu}[\p{L}\p{N}'’&-]*|\d+)(?: (?:\p{Lu}[\p{L}\p{N}'’&-]*|`,
    String.raw`\d+)|, \d{4}\b)+`,
  ].join(''),
  'gu'
)
const CAPITAL = /^[\p{Lu}\d]/u

/** None of a text in title case: a copied headline is no name. */
const fixedIn = (text: string) => {
  const words = text.split(/\s+/)
  const isTitleCase =
    words.filter((word) => CAPITAL.test(word)).length > words.length * 0.6
  return isTitleCase ? [] : Array.from(text.matchAll(FIXED), ([name]) => name)
}

/** Each name becomes one word, so a long title is no copied sentence. */
const without = (text: string, names: string[]) => {
  let joined = ` ${wordsOf(text).join(' ')} `
  for (const [index, name] of names.entries()) {
    const words = wordsOf(name).join(' ')
    if (words) joined = joined.replaceAll(` ${words} `, ` #${index} `)
  }
  return joined.trim().split(' ')
}

/** @returns The first words in a row a source holds too, or `null` */
export const copiedRun = (
  texts: string[],
  paragraphs: string[],
  names: string[]
): string | null => {
  const known = [...names, ...paragraphs.flatMap(titlesIn)]
  for (const text of texts.map(withoutCredits)) {
    const longest = [...known, ...fixedIn(text)].sort(
      (a, b) => b.length - a.length
    )
    const source = new Set(
      paragraphs.flatMap((from) => runsOf(without(from, longest)))
    )
    const run = runsOf(without(text, longest)).find((r) => source.has(r))
    if (run) return run.replace(/#\d+/g, '…')
  }
  return null
}

export const copiesSource = (
  texts: string[],
  paragraphs: string[],
  names: string[]
): boolean => copiedRun(texts, paragraphs, names) !== null
