/**
 * Claims without the words of their quotes, to keep a reading while the text
 * of a page stays in memory only.
 *
 * @module domains/news/utils/source-claims/placed
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import type { PlacedClaim } from '@news/cache/page-reading'
import { wordsOf } from './words'

const paragraphOf = (
  { source, paragraph }: Pick<QuotedClaim, 'source' | 'paragraph'>,
  pages: readonly SourcePage[]
) =>
  pages.find(({ number }) => number === source)?.paragraphs[paragraph - 1] ?? ''

/** @returns `null` when the quote is not in its paragraph: it proves nothing */
export const placed = (
  { quote, ...claim }: QuotedClaim,
  pages: readonly SourcePage[]
): PlacedClaim | null => {
  const text = paragraphOf(claim, pages)
  const words = [...text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)].map((match) => ({
    word: wordsOf(match[0]).join(''),
    start: match.index,
    end: match.index + match[0].length,
  }))
  const wanted = wordsOf(quote)
  const first = words.findIndex((_, index) =>
    wanted.every((word, offset) => words[index + offset]?.word === word)
  )
  if (first < 0 || wanted.length === 0) return null
  const { end } = words[first + wanted.length - 1]
  return { ...claim, at: [words[first].start, end] }
}

export const quoted = (
  { at: [start, end], ...claim }: PlacedClaim,
  pages: readonly SourcePage[]
): QuotedClaim => ({
  ...claim,
  quote: paragraphOf(claim, pages).slice(start, end),
})
