/**
 * The reported facts that are about one sentence: those that share its names
 * or numbers. The work's own name is in most sentences and says nothing.
 *
 * @module domains/news/services/review-pages/alerts/evidence
 */
import { fold } from '@news/utils/story-input/clashes'
import type { FactRow } from '@news/utils/review-view'

/** Rows that describe the story, not a claim one sentence makes. */
const GENERAL = new Set(['Work', 'Event', 'Name quoted', 'Season'])
const COMMON = new Set(
  'the and for with from new anime manga series season premiere'.split(' ')
)
const MAX = 3

const wordsOf = (text: string) =>
  (fold(text).match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (word) => (word.length > 2 || /\d/.test(word)) && !COMMON.has(word)
  )

export const evidence = (facts: FactRow[]) => {
  const work = new Set(
    facts.filter((f) => f.name === 'Work').flatMap((f) => wordsOf(f.value))
  )
  const claims = facts
    .filter((fact) => !GENERAL.has(fact.name))
    .map((fact) => ({
      fact,
      words: [...new Set(wordsOf(fact.value))].filter((w) => !work.has(w)),
    }))
  return (sentence: string): FactRow[] => {
    const said = new Set(wordsOf(sentence))
    return claims
      .map(({ fact, words }) => {
        const shared = words.filter((word) => said.has(word)).length
        const isAbout = shared >= Math.min(2, words.length)
        return { fact, shared: isAbout ? shared : 0 }
      })
      .filter(({ shared }) => shared > 0)
      .sort((a, b) => b.shared - a.shared)
      .slice(0, MAX)
      .map(({ fact }) => fact)
  }
}
