/**
 * A sentence of names, titles, roles and dates has one way to be said.
 *
 * @module domains/news/utils/source-claims/credit-lines
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'

/** Every small word such a sentence takes. */
const CREDIT = new Set(
  `a an the and or of by for with from in on at to is are was were will be has
  have also both each its their as two three four five tenth original light
  novel novels manga anime series film season volume volumes chapter compiled
  book books story author artist writer director composer written illustrated
  illustrations illustration art drawn directed composed produced created
  adaptation adaptations magazine magazines website websites site publisher
  publishes published publishing issue issues issued release releases released
  serialized serialization serialize previously english japanese japan version
  print digital spanning titled entitled wa no ni mo de na ga wo`.split(/\s+/)
)
const WORD = /[\p{L}\p{M}\p{N}]+/gu
const SMALL = /^\p{Ll}/u

/** `illustrations by chibi`: who follows `by` is a name, however written. */
const isCreditLine = (sentence: string) => {
  const words = sentence.match(WORD) ?? []
  return words.every(
    (word, at) =>
      !SMALL.test(word) || CREDIT.has(word) || words[at - 1] === 'by'
  )
}

/** @returns The text without its credit lines, which nobody can reword */
export const withoutCredits = (text: string): string => {
  const pieces = piecesOf([text])
  const told = pieces.filter((piece) => !isCreditLine(piece))
  return told.length === pieces.length ? text : told.join(' ')
}
