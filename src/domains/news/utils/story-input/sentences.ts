/**
 * The facts as the writer reads them. The first line tells the news from the
 * facts present, never from the name of an event.
 *
 * @module domains/news/utils/story-input/sentences
 */
import { aboutLines, lengthLines } from './about-text'
import { newsSentence } from './news-sentence'
import { claimText } from './claim-text'
import { knownPeople } from './known-people'
import { includes } from './tell'
import { closed } from './words'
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
  const known = knownPeople(facts)
  const isPerson = ({ kind }: Claim) => kind === 'cast' || kind === 'staff'
  /** Songs of an earlier season are no context of other news. */
  const isUseful = (claim: Claim) =>
    !isPerson(claim) && (claim.kind !== 'song' || events.includes('music'))
  const label = ({ isContext }: Claim) => (isContext ? 'Context' : KNOWN_BEFORE)
  const of = (novelty: Claim['novelty']) =>
    rest.filter((claim) => claim.novelty === novelty).slice(0, 12)
  return [
    `The news: ${newsSentence(facts, values)}`,
    ...(announcedBy ? [`Announced by: ${announcedBy}.`] : []),
    ...of('new').map((claim) => `Also new: ${claimText(claim)}.`),
    ...lengthLines(facts).map((line) => closed(`Also new: ${line}`)),
    // Whoever writes and publishes a new work is part of its news.
    ...aboutLines(facts).map((line) =>
      closed(`${events[0] === 'new-manga' ? 'Also new' : 'Context'}: ${line}`)
    ),
    ...(nativeTitle ? [`Native title: ${nativeTitle}.`] : []),
    ...(known.length ? [`${label(known[0])}: ${includes(known)}.`] : []),
    ...of('background')
      .filter(isUseful)
      .map((claim) => `${label(claim)}: ${claimText(claim)}.`),
  ]
}
