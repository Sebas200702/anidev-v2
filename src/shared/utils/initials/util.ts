/**
 * The letters drawn where a person or group has no picture.
 *
 * @module shared/utils/initials/util
 */
import { formatPersonName } from '@utils/person-name'

/** Scripts written without spaces or initials: the first character stands. */
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u
const WORD_BREAK = /[^\p{L}\p{M}\p{N}'’]+/u
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u

/**
 * @param name - As stored, `Family, Given` included
 * @returns First and last initial (`FM`), one letter for one word (`Q`), the
 * first character of a Japanese name, or `''` for a blank name
 */
export const getInitials = (name: string): string => {
  const shown = formatPersonName(name)
    .replace(/[(（].*?[)）]/g, ' ')
    .trim()
  const words = shown
    .split(WORD_BREAK)
    .filter((word) => LETTER_OR_DIGIT.test(word))
  const first = words[0]
  // Nothing but symbols: the first one is all there is.
  if (!first) return Array.from(shown)[0] ?? ''
  if (UNSPACED.test(shown) && !/\p{sc=Latin}/u.test(shown)) {
    return Array.from(first)[0]
  }
  // A number name ("22/7") reads as its first digits.
  if (words.every((word) => /^\p{N}+$/u.test(word))) return first.slice(0, 2)
  const letter = (word: string) =>
    Array.from(word).find((char) => LETTER_OR_DIGIT.test(char)) ?? ''
  const last = words.length > 1 ? letter(words[words.length - 1]) : ''
  return `${letter(first)}${last}`.toLocaleUpperCase('en')
}
