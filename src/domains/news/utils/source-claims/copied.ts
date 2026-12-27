/**
 * A draft may not repeat its source: names and titles apart, no eight words in
 * a row are the same.
 *
 * @module domains/news/utils/source-claims/copied
 */
import { wordsOf } from './words'

const RUN = 8

const runsOf = (words: string[]) =>
  words.slice(RUN - 1).map((_, at) => words.slice(at, at + RUN).join(' '))

/** Each name becomes one word, so a long title is no copied sentence. */
const without = (text: string, names: string[]) => {
  let joined = ` ${wordsOf(text).join(' ')} `
  for (const [index, name] of names.entries()) {
    const words = wordsOf(name).join(' ')
    if (words) joined = joined.replaceAll(` ${words} `, ` #${index} `)
  }
  return joined.trim().split(' ')
}

export const copiesSource = (
  texts: string[],
  paragraphs: string[],
  names: string[]
): boolean => {
  const longest = [...names].sort((a, b) => b.length - a.length)
  const source = new Set(
    paragraphs.flatMap((text) => runsOf(without(text, longest)))
  )
  return texts.some((text) =>
    runsOf(without(text, longest)).some((run) => source.has(run))
  )
}
