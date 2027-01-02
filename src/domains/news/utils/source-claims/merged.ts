/**
 * The verified claims of a reading as merged claims of the story.
 *
 * @module domains/news/utils/source-claims/merged
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import type { Claim } from '@news/utils/story-input'
import { keyOf } from '@news/utils/story-input/keys'
import { namedAbout, SEASON } from './about'
import { toClaimValue } from './to-claim'
import { holds } from './words'

/** A first season is no season to name: pages just say the title. */
export const seasonOf = (about = '') => {
  const season = seasonsIn(about)[0]?.season ?? null
  return season === '1' ? null : season
}

const PRINT = /\b(?:manga|novels?|stage|game)\b/i
/** `Foo anime` is Foo; the manga of Foo, or Bar, is not. */
const isOtherWork = (about = '', main = '') => {
  if (!about || !main) return false
  const name = (text: string) => text.replace(SEASON, '')
  const isSame =
    holds(name(about), name(main)) || holds(name(main), name(about))
  return !isSame || (PRINT.test(about) && !PRINT.test(main))
}

export const toClaims = (
  verified: QuotedClaim[],
  work: string | null,
  season: string | null,
  pages: readonly SourcePage[]
): Claim[] => {
  const merged = new Map<string, Claim>()
  for (const claim of verified) {
    const { about } = claim.extras
    const other = seasonOf(about)
    // Of another season or work: true, but not this news.
    const isOther =
      claim !== verified[0] &&
      ((other !== null && other !== season) ||
        isOtherWork(
          namedAbout(about),
          namedAbout(verified[0].extras.about) || (work ?? '')
        ))
    const value = toClaimValue(claim, work)
    if (!value) continue
    const outlet = pages.find(({ number }) => number === claim.source)
    const key = keyOf(value)
    const old = merged.get(key)
    const isOld = isOther || claim.novelty === 'background'
    merged.set(key, {
      ...(old ?? value),
      ...(!isOther && claim.isListed && { isContext: true }),
      novelty: isOld || old?.novelty === 'background' ? 'background' : 'new',
      outlets: [
        ...new Set([...(old?.outlets ?? []), outlet?.sourceName ?? '']),
      ],
    } as Claim)
  }
  return [...merged.values()]
}
