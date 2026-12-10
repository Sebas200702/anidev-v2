/**
 * JS-side normalization of a search query, mirrored by the SQL builders.
 *
 * @module lib/db/text-rank/helpers
 */
import {
  ACCENTED_CHARACTERS,
  SEARCH_MAX_WORDS,
  UNACCENTED_CHARACTERS,
} from './constants'
import type { SearchTerms } from './types'

/** Plain letter → every accented form it folds from (`e` → `éèêëē`). */
const accentedForms = [...UNACCENTED_CHARACTERS].reduce<Record<string, string>>(
  (forms, plain, index) => {
    forms[plain] = `${forms[plain] ?? ''}${[...ACCENTED_CHARACTERS][index]}`
    return forms
  },
  {}
)

/**
 * Regex source matching a normalized word in accented text: each foldable
 * letter becomes a class of its plain and accented forms
 * (`pokemon` → `pok[eéèêëē]m[oóòôöõō]n`).
 *
 * @remarks Lets the per-row word tests run `~*` on the raw column, which
 * measured several times faster than folding every text with `translate()`.
 * Words only hold letters and digits, so nothing else needs escaping.
 *
 * @param word - A normalized word ({@link splitSearchWords})
 */
export const accentTolerantPattern = (word: string): string =>
  [...word]
    .map((letter) =>
      accentedForms[letter] ? `[${letter}${accentedForms[letter]}]` : letter
    )
    .join('')

/**
 * Lower-cases `value`, strips its diacritics and trims it.
 *
 * @param value - Raw user text
 * @returns The accent- and case-folded text
 *
 * @example
 * ```typescript
 * normalizeSearchText(' Pokémon ') // 'pokemon'
 * ```
 */
export const normalizeSearchText = (value: string): string =>
  value.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().trim()

/** Every word of `value` in order: runs of letters or digits. */
const wordsOf = (value: string): string[] =>
  normalizeSearchText(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

/**
 * Distinct words of a query, split on whitespace, commas and punctuation.
 *
 * @remarks Words only hold letters and digits, so they are safe inside a
 * regular expression; they are still bound as parameters.
 *
 * @param query - Raw user text
 * @returns At most {@link SEARCH_MAX_WORDS} normalized words
 */
export const splitSearchWords = (query: string): string[] =>
  [...new Set(wordsOf(query))].slice(0, SEARCH_MAX_WORDS)

/**
 * Normalized forms of a query used by the tier and similarity builders.
 *
 * @param query - Raw user text
 * @returns `text` (folded query), `key` (its words joined by one space, in
 * order) and `words` ({@link splitSearchWords})
 */
export const buildSearchTerms = (query: string): SearchTerms => ({
  text: normalizeSearchText(query),
  key: wordsOf(query).join(' '),
  words: splitSearchWords(query),
})
