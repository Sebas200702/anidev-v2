/**
 * Our headline against those of the outlets: the same words in the same order
 * are theirs, however few. Pure.
 *
 * @module domains/news/utils/headline-copied/util
 */
import { without } from '@news/utils/source-claims/strip'
import { wordsOf } from '@news/utils/source-claims/words'

/** Of our words, that stand in theirs in a row. */
const LARGE_PART = 0.8
/** `X gets a season` has no other way to be said. */
const MIN_WORDS = 4
const MAX_HEADLINE = 25

const isHeadline = (paragraph: string) =>
  !/\.["”’)]*\s*$/.test(paragraph) &&
  paragraph.split(/\s+/).length <= MAX_HEADLINE

/** A name is one word, whichever it is. */
const wordsIn = (text: string, names: readonly string[]) =>
  wordsOf(without(text, names, { sign: 'nameofit', isAnyCase: true }))

/** @returns The longest run of words of `a` that stands in `b` */
const runOf = (a: string[], b: string[]) => {
  const there = ` ${b.join(' ')} `
  let longest = 0
  for (let from = 0; from < a.length; from++) {
    while (
      from + longest < a.length &&
      there.includes(` ${a.slice(from, from + longest + 1).join(' ')} `)
    ) {
      longest++
    }
  }
  return longest
}

/** @returns The headline it repeats, or `null` */
export const copiedHeadline = (
  title: string,
  paragraphs: readonly string[],
  names: readonly string[]
): string | null => {
  const said = wordsIn(title, names)
  if (said.length < MIN_WORDS) return null
  return (
    paragraphs
      .filter(isHeadline)
      .find(
        (theirs) =>
          runOf(said, wordsIn(theirs, names)) >= said.length * LARGE_PART
      ) ?? null
  )
}

/** A headline has no full stop; an ellipsis, initials and names keep theirs. */
export const plainHeadline = (title: string, names: readonly string[] = []) => {
  const text = title.trim()
  const isPart =
    /\.\p{L}*\.$/u.test(text) ||
    names.some((name) => name.endsWith('.') && text.endsWith(name))
  return isPart ? text : text.replace(/\.$/, '')
}
