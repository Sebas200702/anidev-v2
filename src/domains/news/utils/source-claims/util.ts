/**
 * The verified claims of a reading as the facts of a story, and where they
 * contradict what the scraper's rules read on the same pages.
 *
 * @module domains/news/utils/source-claims/util
 */
import type { QuotedClaim, Reading } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import type { Claim, ReportedFacts } from '@news/utils/story-input'
import { keyOf } from '@news/utils/story-input/keys'
import { SEASON } from './about'
import { clashesOf } from './clashes'
import { leadOf } from './lead'
import { EVENT_OF, toClaimValue } from './to-claim'
import { verifyClaim } from './verify'
import { holds } from './words'

const RELATION = /^(spin-?off|prequel|remake|sequel)$/i

const LENGTH = ['lastVolume', 'lastChapter', 'ends']

/** A first season is no season to name: pages just say the title. */
const seasonOf = (about = '') => {
  const season = seasonsIn(about)[0]?.season ?? null
  return season === '1' ? null : season
}

/** The work of the main claim, when some page really names it. */
const workOf = (main: QuotedClaim, pages: readonly SourcePage[]) => {
  const named = (main.extras.about ?? '').replace(SEASON, '').trim()
  const text = pages.flatMap(({ paragraphs }) => paragraphs).join('\n')
  return named && holds(text, named) ? named : null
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

const toClaims = (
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
        isOtherWork(about, verified[0].extras.about))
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

export interface ReadFacts {
  facts: ReportedFacts
  /** `false`: written from what else was verified, so a person decides. */
  isMainRead: boolean
}

/**
 * @param labelled - Gives what no reader sees (native title, video) and may
 *   contradict a value; it never decides what is new.
 * @returns `null` when no claim that is news stands on its quote
 */
export const factsOfReading = (
  reading: Reading,
  pages: readonly SourcePage[],
  labelled: ReportedFacts
): ReadFacts | null => {
  const { lead, isMainRead } = leadOf(reading, pages)
  const event = lead && EVENT_OF[lead.kind]
  if (!lead || !event) return null
  const leadText =
    pages.find(({ number }) => number === lead.source)?.paragraphs[
      lead.paragraph - 1
    ] ?? ''
  const verified = [
    lead,
    ...reading.claims
      .filter(
        (claim) => claim.quote !== lead.quote || claim.value !== lead.value
      )
      .flatMap((claim) => verifyClaim(claim, pages, leadText) ?? []),
  ]
  const work = workOf(lead, pages) ?? labelled.work
  const season = seasonOf(lead.extras.about) ?? labelled.season
  const said = RELATION.exec(lead.extras.relation ?? '')?.[1].toLowerCase()
  const of = (kind: QuotedClaim['kind']) =>
    verified.find((claim) => claim.kind === kind && claim.novelty === 'new')
  // Heavier events the rules saw still hold the story for a person.
  const grave = labelled.events.filter((e) => e === 'death' || e === 'business')
  const others = verified.flatMap(({ kind, novelty }) =>
    novelty === 'new' ? (EVENT_OF[kind] ?? []) : []
  )
  const facts: ReportedFacts = {
    ...labelled,
    events: [...new Set([event, ...others, ...grave])],
    work,
    season,
    relation: said?.replace(/^spin-?off$/, 'spin-off') ?? null,
    eventName:
      of('title')?.value ?? (event === 'new-manga' ? lead.value : null),
    // Beside the quoted claims, only where the headline says it ends.
    about: labelled.about.filter(
      ({ kind }) => event === 'ending' && LENGTH.includes(kind)
    ),
    announcedBy: of('announcer')?.value ?? null,
    licensor: event === 'license' ? lead.value : null,
    eventOutlets: [
      pages.find(({ number }) => number === lead.source)?.sourceName ?? '',
    ],
    claims: [
      ...toClaims(verified, work, season, pages),
      // The reader sees no video link; the rules found the page's own.
      ...(of('trailer')
        ? labelled.claims.filter(({ kind }) => kind === 'trailer')
        : []),
    ],
  }
  const conflicts = [...labelled.conflicts, ...clashesOf(facts, labelled)]
  return { facts: { ...facts, conflicts }, isMainRead }
}
