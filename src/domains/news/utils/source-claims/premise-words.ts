/**
 * How much of the premise we store a sentence shares: enough, and it tells the
 * plot.
 *
 * @module domains/news/utils/source-claims/premise-words
 */
import { runsIn } from './names'
import { PEOPLE_WORDS } from './ordinary'
import type { Told } from './supported'
import { premiseOf } from './titles'
import { COMMON } from './vocabulary'
import { wordsOf } from './words'

/** @param ignored - Words that point at somebody, in a plot or not */
export const premiseReader = (
  story: Told,
  ignored: RegExp,
  pronoun: RegExp
) => {
  const premise = premiseOf(story)
  const isPlain = (word: string) => COMMON.has(word) || PEOPLE_WORDS.has(word)
  const said = wordsOf(premise.replace(ignored, ' '))
  const words = new Set(
    said.filter((word) => word.length > 3 && !isPlain(word))
  )
  const names = new Set(
    runsIn(premise, isPlain)
      .filter(({ isFirst }) => !isFirst)
      .flatMap(({ name }) => name.split(' '))
  )
  return {
    shared: (text: string) =>
      new Set(wordsOf(text).filter((word) => words.has(word))).size,
    /** Named as who acts, never as a part somebody plays. */
    names: (text: string) => {
      const [before] = text.split(pronoun)
      return runsIn(before.replace(/\b(?:as|of) \p{Lu}\w*/gu, ' '), isPlain)
        .flatMap(({ name }) => name.split(' '))
        .some((name) => names.has(name))
    },
  }
}
