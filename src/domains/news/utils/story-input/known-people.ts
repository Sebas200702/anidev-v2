/**
 * Whom the story names without announcing: a few, or they swamp the news.
 *
 * @module domains/news/utils/story-input/known-people
 */
import type { ReportedFacts } from './types'

export const MAX_KNOWN = 3

/** The first ones, main roles in every source, and those more outlets give. */
/** Who the page names without saying since when: true of the work, no more. */
export const openPeople = ({
  claims,
  events,
}: Pick<ReportedFacts, 'claims' | 'events'>) =>
  knownPeople({
    events,
    claims: claims.flatMap((claim) =>
      claim.novelty === 'unknown'
        ? [{ ...claim, novelty: 'background' as const }]
        : []
    ),
  })

export const knownPeople = ({
  claims,
  events,
}: Pick<ReportedFacts, 'claims' | 'events'>) => {
  const old = claims.filter(({ novelty }) => novelty === 'background')
  const of = (kind: 'cast' | 'staff') =>
    old
      .filter((claim) => claim.kind === kind)
      .toSorted((a, b) => b.outlets.length - a.outlets.length)
  const [first, second] =
    events[0] === 'staff'
      ? [of('staff'), of('cast')]
      : [of('cast'), of('staff')]
  const people = first.length > 0 ? first : second
  return people
    .filter(({ isContext }) => !!isContext === !!people[0].isContext)
    .slice(0, MAX_KNOWN)
}
