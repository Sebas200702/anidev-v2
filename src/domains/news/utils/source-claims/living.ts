/**
 * A reading without the people its pages call dead: the story waits for a
 * person, and no claim says they join anything.
 *
 * @module domains/news/utils/source-claims/living
 */
import type { QuotedClaim, Reading } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { isDeceased } from '@news/utils/deceased'
import type { ReportedFacts } from '@news/utils/story-input'

const isCredit = ({ kind }: QuotedClaim) => kind === 'cast' || kind === 'staff'

export const livingOnly = (
  reading: Reading,
  pages: readonly SourcePage[],
  { events, deceased = [] }: Pick<ReportedFacts, 'events' | 'deceased'>
): { alive: Reading; deceased: string[] } => {
  // A death is told as what it is.
  if (events.includes('death') || reading.main?.kind === 'death') {
    return { alive: reading, deceased: [] }
  }
  const texts = pages.flatMap(({ paragraphs }) => paragraphs)
  const isGone = (claim: QuotedClaim) =>
    isCredit(claim) &&
    (deceased.includes(claim.value) || isDeceased(claim.value, texts))
  const { main, claims } = reading
  const gone = [...(main ? [main] : []), ...claims].filter(isGone)
  return {
    alive: {
      ...reading,
      main: main && !isGone(main) ? main : null,
      claims: claims.filter((claim) => !isGone(claim)),
    },
    deceased: [...new Set([...deceased, ...gone.map(({ value }) => value)])],
  }
}
