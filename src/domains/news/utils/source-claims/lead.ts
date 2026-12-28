/**
 * Which claim of a reading the story stands on.
 *
 * @module domains/news/utils/source-claims/lead
 */
import type { QuotedClaim, Reading } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { EVENT_OF } from './to-claim'
import { gives, isOfHeadline, verifyClaim } from './verify'

const isNews = ({ novelty, kind }: QuotedClaim) =>
  novelty === 'new' && EVENT_OF[kind] !== undefined

const MORE = /\b(?:more|new|additional)\b/i
const isMorePeople = (text: string, claim: QuotedClaim) =>
  ['cast', 'staff'].includes(claim.kind) &&
  MORE.test(text) &&
  isOfHeadline(text, claim)

/** The main claim, or else a new one that some headline gives itself. */
export const leadOf = (
  { main, claims }: Reading,
  pages: readonly SourcePage[]
) => {
  const first = main && verifyClaim(main, pages)
  const headlines = pages.map(({ paragraphs }) => paragraphs[0])
  if (first && isNews(first)) {
    const isMainRead = headlines.some((text) => isOfHeadline(text, first))
    return { lead: first, isMainRead }
  }
  const others = claims
    .filter(({ novelty }) => novelty === 'new')
    .flatMap((claim) => verifyClaim(claim, pages) ?? [])
    .filter(isNews)
  const told =
    others.find((claim) => headlines.some((text) => gives(text, claim))) ??
    // `Unveils More Staff` names nobody of the list it announces.
    others.find((claim) =>
      headlines.some((text) => isMorePeople(text, claim))
    )
  return { lead: told ?? others[0], isMainRead: told !== undefined }
}
