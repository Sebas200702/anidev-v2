/**
 * A text without some names: the words of a title or of a value are no news.
 *
 * @module domains/news/utils/source-claims/strip
 */
import { wordsOf } from './words'

const TOKEN = /[\p{L}\p{M}\p{N}]+/gu
const isCapital = (word: string) => !/^\p{Ll}/u.test(word)

/**
 * The text with a sign where each name stood, the rest as written. A name of
 * one word needs its capital: the title "Dead" takes no "dead" away.
 */
export const without = (
  text: string,
  names: readonly (string | null | undefined)[],
  /** `isAnyCase`: also a name of one word, in lower case. */
  { sign = '|', isAnyCase = false } = {}
): string => {
  const plain = text.normalize('NFKC')
  const tokens = [...plain.matchAll(TOKEN)].map((match) => ({
    raw: match[0],
    word: wordsOf(match[0]).join(''),
    from: match.index,
  }))
  const wanted = names
    .map((name) => wordsOf(name ?? ''))
    .filter((words) => words.length > 0)
    .sort((a, b) => b.length - a.length)
  let left = ''
  let cut = 0
  for (let at = 0; at < tokens.length; at++) {
    const found = wanted.find(
      (words) =>
        words.every((word, next) => tokens[at + next]?.word === word) &&
        (isAnyCase || words.length > 1 || isCapital(tokens[at].raw))
    )
    if (!found) continue
    const last = tokens[at + found.length - 1]
    left += `${plain.slice(cut, tokens[at].from)} ${sign} `
    cut = last.from + last.raw.length
    at += found.length - 1
  }
  return left + plain.slice(cut)
}
