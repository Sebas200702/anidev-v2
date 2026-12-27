/**
 * The facts as the writer reads them. The first line tells the news from the
 * facts present, never from the name of an event.
 *
 * @module domains/news/utils/story-input/sentences
 */
import { newsSentence } from './news-sentence'
import { claimText } from './claim-text'
import type { Claim, ReportedFacts } from './types'

const KNOWN_BEFORE = 'Known before, not news'

/** The news first, then what else is new, then what is told as known. */
export const reportedFacts = (
  facts: ReportedFacts,
  values: Claim[]
): string[] => {
  const { announcedBy, nativeTitle, claims, events } = facts
  const rest = claims.filter(
    (claim) =>
      !values.includes(claim) &&
      !(claim.kind === 'trailer' && events[0] === 'trailer')
  )
  const of = (novelty: Claim['novelty']) =>
    rest.filter((claim) => claim.novelty === novelty).slice(0, 12)
  return [
    `The news: ${newsSentence(facts, values)}`,
    ...(announcedBy ? [`Announced by: ${announcedBy}.`] : []),
    ...of('new').map((claim) => `Also new: ${claimText(claim)}.`),
    ...(nativeTitle ? [`Native title: ${nativeTitle}.`] : []),
    ...of('background').map(
      (claim) =>
        `${claim.isContext ? 'Context' : KNOWN_BEFORE}: ${claimText(claim)}.`
    ),
  ]
}
