/**
 * A sentence a page says, judged by code: no claim of a model is asked for.
 * One or two page sentences in a row hold every word that asserts something,
 * each clause keeps its names beside its own acts and dates, `from`, `to`, `by`,
 * `before` and `after` lead to the same thing, and nothing is negated or hedged
 * differently.
 *
 * @module domains/news/utils/source-claims/stands
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { asserted, hedgesOf, type Part, partsOf } from './stands-parts'
import {
  FIRST_PERSON,
  GRAVE_ACT,
  isNegated,
  PERSON_PRONOUN,
  waysOf,
} from './stands-words'
import { type Window, windowsOf } from './stands-page'
import { without } from './strip'

const partsIn = ({ text, heading }: Window): Part[] => {
  const extra = asserted(heading)
  return piecesOf([text])
    .flatMap(partsOf)
    .map((part) => ({ ...part, words: new Set([...part.words, ...extra]) }))
}

/**
 * @param titles - Names of the work: the page is about it, so a sentence may
 *   name it where the page says "the series"
 */
export const standsOn = (
  sentence: string,
  paragraphs: readonly string[],
  titles: readonly string[] = []
): boolean => {
  const said = without(sentence, [...titles])
  const isTheirs = FIRST_PERSON.test(said) || PERSON_PRONOUN.test(said)
  if (isTheirs || GRAVE_ACT.test(said)) return false
  const wanted = asserted(said)
  const parts = partsOf(said)
  if (!wanted.length) return false
  const polarity = isNegated(said)
  const hedges = hedgesOf(said)
  const ways = waysOf(said)
  return windowsOf(paragraphs).some((window) => {
    const { text, heading } = window
    if (isNegated(text) !== polarity || hedgesOf(text) !== hedges) {
      return false
    }
    const held = new Set(asserted(`${heading} ${text}`))
    if (!wanted.every((word) => held.has(word))) return false
    // `from A to B` is not found where the page goes from B to A.
    const given = waysOf(`${heading} ${text}`)
    if (!ways.every((way) => given.includes(way))) return false
    const own = partsIn(window)
    return parts.every((part) =>
      own.some((other) =>
        part.anchors.every(
          (word) => other.words.has(word) || other.anchors.includes(word)
        )
      )
    )
  })
}
