/**
 * What the page itself settles about two alarms of its dates and numbers.
 *
 * @module domains/news/services/composer/on-page
 */
import { wordsOf } from '@news/utils/source-claims/words'
import { isCounted, numberOf, runsOf } from '@news/utils/support'

/** `The date differs: January 8 (news) vs December 27, 2026 (our catalog)`. */
const DIFFERS = /^The date differs: .+ \(news\) vs (.+) \(our catalog\)$/
const STARTS =
  /\b(?:stream\w*|premier\w*|debut\w*|air(?:s|ed|ing)?|broadcast\w*)\b/i

/**
 * A series that streams before it is on television has two starts: a page that
 * tells the one our catalog has contradicts nothing.
 */
export const isOtherStart = (conflict: string, pages: string[]): boolean => {
  const [, ours] = DIFFERS.exec(conflict) ?? []
  if (!ours) return false
  const wanted = wordsOf(ours)
  return pages
    .flatMap((text) => text.split(/(?<=[.!?])\s+/))
    .some((text) => {
      const words = new Set(wordsOf(text))
      return STARTS.test(text) && wanted.every((word) => words.has(word))
    })
}

/** `five`, where the article or the page lists five. */
export const isSummed = (
  word: string,
  texts: string[],
  pages: string[]
): boolean => {
  const counts = runsOf(pages)
  return (
    isCounted(word, texts) || counts.some((count) => numberOf(word) === count)
  )
}
