/**
 * A claim a page only tells as somebody's word, told as fact: firmer than the
 * source. A person sees it.
 *
 * @module domains/news/services/composer/attributed
 */
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { wordsOf } from '@news/utils/source-claims/words'

const HEDGE = /\baccording to\b[^,.]*|\breportedly\b|\ballegedly\b/i
const SAYS =
  /\b(?:according to|reportedly|allegedly|says?|said|stated?|reports?|reported|claims?|claimed)\b/i

/** Words that carry the claim. */
const substance = (text: string) =>
  wordsOf(text).filter((word) => word.length > 3 || /\d/.test(word))

const claimsOf = (pages: string[]) =>
  piecesOf(pages).flatMap((sentence) => {
    const hedge = HEDGE.exec(sentence)?.[0]
    const words = substance(sentence.replace(HEDGE, ''))
    return hedge && words.length >= 3 ? [{ hedge, words }] : []
  })

/** Who the page says tells it, when the sentence tells it as fact. */
export const lostSourceOf = (
  sentence: string,
  pages: string[]
): string | null => {
  if (SAYS.test(sentence)) return null
  const own = new Set(substance(sentence))
  const found = claimsOf(pages).find(
    ({ words }) =>
      words.filter((word) => own.has(word)).length >= words.length * 0.6
  )
  return found?.hedge ?? null
}

export const lostSources = (
  { standfirst, body }: NewsDraft,
  pages: string[]
): NewsCheckFlag[] => {
  const told = [
    { text: standfirst, block: 'standfirst' as const },
    ...body.map((part, block) => ({
      text: 'text' in part ? part.text : '',
      block,
    })),
  ]
  return told.flatMap(({ text, block }) =>
    piecesOf([text])
      .filter((sentence) => lostSourceOf(sentence, pages))
      .map((sentence) => ({ kind: 'phrase' as const, text: sentence, block }))
  )
}
