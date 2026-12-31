/**
 * A quote a model cut with dots, found whole in its paragraph. Pure.
 *
 * @module domains/news/utils/source-claims/cut-quote
 */
const CUT = /\.{3}|…/
const WORD = /[\p{L}\p{N}]+/gu
/** Fewer words than this match anywhere. */
const MIN_WORDS = 3

/** @returns Its parts, or `null` when nothing was cut inside it */
export const cutOf = (quote: string): string[] | null => {
  const parts = quote.split(CUT).filter((part) => part.match(WORD))
  return parts.length > 1 ? parts : null
}

const patternOf = (part: string) =>
  `(?<![\\p{L}\\p{N}])${part.match(WORD)?.join('[^\\p{L}\\p{N}]+')}(?![\\p{L}\\p{N}])`

/** @returns The page's text from the first part to the last, in order */
export const spanIn = (paragraph: string, parts: string[]): string | null => {
  const isShort = parts.some(
    (part) => (part.match(WORD)?.length ?? 0) < MIN_WORDS
  )
  if (isShort) return null
  const pattern = new RegExp(parts.map(patternOf).join('[^]*?'), 'iu')
  return pattern.exec(paragraph)?.[0] ?? null
}
