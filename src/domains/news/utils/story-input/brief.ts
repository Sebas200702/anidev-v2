/**
 * Whether a story holds enough for an article. One sentence of news with
 * nothing around it stays a brief: a model could only pad it.
 *
 * @module domains/news/utils/story-input/brief
 */
import { aboutLines, lengthLines } from './about-text'
import { newsValues } from './main-claim'
import type { ReportedFacts } from './types'

const MIN_NEWS = 2
/** This many facts about the work make a paragraph beside the news. */
const MIN_ABOUT = 3

export const isBrief = (facts: ReportedFacts): boolean => {
  const values = newsValues(facts)
  const others = facts.claims.filter(
    (claim) =>
      claim.novelty === 'new' &&
      claim.kind !== 'trailer' &&
      !values.includes(claim)
  )
  const news =
    Math.max(1, values.length) + others.length + lengthLines(facts).length
  const about =
    aboutLines(facts).length +
    facts.claims.filter(({ isContext }) => isContext).length
  return news < MIN_NEWS && about < MIN_ABOUT
}
