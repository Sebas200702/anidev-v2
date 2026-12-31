/**
 * Whether a sentence only says the headline again. Pure.
 *
 * @module domains/news/utils/headline-repeats/util
 */
export const wordsOf = (text: string): string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

const EMPTY = new Set(['a', 'an', 'the', 'el', 'la', 'un', 'una'])

/** No word of it is new. */
export const repeatsHeadline = (text: string, headline: string): boolean => {
  const said = new Set(wordsOf(headline))
  return wordsOf(text).every((word) => EMPTY.has(word) || said.has(word))
}

/** The text without a first sentence that repeats; never left empty. */
export const withoutRepeat = (text: string, headline: string): string => {
  const [first, ...rest] = text.split(/(?<=[.!?])\s+(?=\p{Lu})/u)
  return rest.length > 0 && repeatsHeadline(first, headline)
    ? rest.join(' ')
    : text
}
