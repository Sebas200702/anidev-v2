/**
 * JS-side words and patterns of a search query, mirrored by the SQL builders.
 *
 * @module lib/db/text-rank/helpers
 */
import { SEARCH_MAX_WORDS } from './constants'
import {
  ACCENTED_FORMS,
  SEARCH_APOSTROPHE_PATTERN,
  foldSearchText,
} from './fold'
import type { SearchTerms } from './types'

/**
 * Regex source matching a folded word in raw text: each foldable letter
 * becomes a class of its plain and accented forms, and an apostrophe may sit
 * between two letters, since folding drops it
 * (`hells` → `h['’…]?[eéèêë…]['’…]?l…`, which matches `Hell's`).
 *
 * @remarks Lets the per-row word tests run `~*` on the raw column, which
 * measured several times faster than folding every text first. Words only
 * hold letters and digits, so nothing else needs escaping.
 *
 * @param word - A folded word ({@link splitSearchWords})
 */
export const accentTolerantPattern = (word: string): string =>
  [...word]
    .map((letter) =>
      ACCENTED_FORMS[letter] ? `[${letter}${ACCENTED_FORMS[letter]}]` : letter
    )
    .join(`${SEARCH_APOSTROPHE_PATTERN}?`)

/** Every word of `value` in order ({@link foldSearchText}, split on spaces). */
const wordsOf = (value: string): string[] =>
  foldSearchText(value).split(' ').filter(Boolean)

/**
 * Distinct words of a query, split on whitespace, commas and punctuation.
 *
 * @remarks Words only hold letters and digits, so they are safe inside a
 * regular expression; they are still bound as parameters.
 *
 * @param query - Raw user text
 * @returns At most {@link SEARCH_MAX_WORDS} folded words
 */
export const splitSearchWords = (query: string): string[] =>
  [...new Set(wordsOf(query))].slice(0, SEARCH_MAX_WORDS)

/**
 * Folded forms of a query used by the tier and similarity builders.
 *
 * @param query - Raw user text
 * @returns `key` (the folded query: its words joined by one space, in order,
 *   equal to `search_fold()` of a text with the same words) and `words`
 *   ({@link splitSearchWords})
 */
export const buildSearchTerms = (query: string): SearchTerms => ({
  key: foldSearchText(query),
  words: splitSearchWords(query),
})
