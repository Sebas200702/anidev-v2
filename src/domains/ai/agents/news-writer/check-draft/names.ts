/**
 * Capitalized words the input never mentions.
 *
 * @module domains/ai/agents/news-writer/check-draft/names
 */
import { MONTHS } from './dates'

const COMMON = new Set([
  ...MONTHS,
  ...'monday tuesday wednesday thursday friday saturday sunday tv japan japanese japón i'.split(
    ' '
  ),
])

const WORD = /\p{L}[\p{L}\p{M}\d]*(?:[’'-]\p{L}+)*/gu
const SENTENCE_START = /(?:^|[.!?…:]\s*)[\s"“«'‘(¿¡]*$/

const keyOf = (word: string) => word.toLowerCase().replace(/[’']s$/, '')

export const wordsOf = (text: string) =>
  new Set([...text.matchAll(WORD)].map(([word]) => keyOf(word)))

/** English headlines capitalize every word: names cannot be told there. */
const isTitleCase = (text: string) => {
  const long = [...text.matchAll(WORD)].filter(([word]) => word.length > 3)
  const capital = long.filter(([word]) => /^\p{Lu}/u.test(word))
  return long.length > 2 && capital.length / long.length > 0.7
}

interface Run {
  start: number
  end: number
  words: number
}

/**
 * A lone word that opens a sentence is skipped: it is capitalized anyway.
 */
export const unknownNames = (
  text: string,
  known: ReadonlySet<string>,
  isHeading: boolean
): string[] => {
  if (isHeading && isTitleCase(text)) return []
  const runs: Run[] = []
  for (const { 0: word, index } of text.matchAll(WORD)) {
    const key = keyOf(word)
    if (!/^\p{Lu}/u.test(word) || known.has(key) || COMMON.has(key)) continue
    const last = runs.at(-1)
    const end = index + word.length
    if (last && text.slice(last.end, index) === ' ') {
      last.end = end
      last.words += 1
    } else runs.push({ start: index, end, words: 1 })
  }
  return runs
    .filter(
      ({ start, words }) =>
        words > 1 || !SENTENCE_START.test(text.slice(0, start))
    )
    .map(({ start, end }) => text.slice(start, end))
}
