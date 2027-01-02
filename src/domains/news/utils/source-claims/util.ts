/**
 * The verified claims of a reading as the facts of a story, and where they
 * contradict what the scraper's rules read on the same pages.
 *
 * @module domains/news/utils/source-claims/util
 */
import type { QuotedClaim, Reading } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import type { ReportedFacts } from '@news/utils/story-input'
import { oneVoiceEach } from '@news/utils/story-input/roles'
import { namedAbout, SEASON } from './about'
import { withAnnounced } from './announced-episode'
import { clashesOf } from './clashes'
import { creditClaims } from './credits'
import { leadOf } from './lead'
import { ofEpisode } from './episode'
import { claimOfOtherPart } from './part-article'
import { livingOnly } from './living'
import { figureClashes } from './figures'
import { isOfWork, type KnownWork } from './page-work'
import { seasonOf, toClaims } from './merged'
import { EVENT_OF } from './to-claim'
import { verifyClaim } from './verify'
import { holds } from './words'

const RELATION = /^(spin-?off|prequel|remake|sequel)$/i

const LENGTH = ['lastVolume', 'lastChapter', 'ends']

/** The work of the main claim, when some page really names it. */
const workOf = (main: QuotedClaim, pages: readonly SourcePage[]) => {
  const named = namedAbout(main.extras.about).replace(SEASON, '').trim()
  const text = pages.flatMap(({ paragraphs }) => paragraphs).join('\n')
  return named && holds(text, named) ? named : null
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
  given: Reading,
  pages: readonly SourcePage[],
  labelled: ReportedFacts & Pick<KnownWork, 'subject'>
): ReadFacts | null => {
  const isOfOther = claimOfOtherPart(pages)
  const { main } = given
  const own = {
    main: main && isOfOther(main) ? null : main,
    claims: given.claims.filter((claim) => !isOfOther(claim)),
  }
  const reading = withAnnounced(own, pages, labelled.events)
  // The model returns some credits and not others: code reads the listed ones.
  const claimed = new Set(reading.claims.map(({ value }) => value))
  const listed = creditClaims(pages).filter(
    (claim) =>
      !claimed.has(claim.value) &&
      claim.value !== reading.main?.value &&
      !isOfOther(claim)
  )
  const { alive, deceased } = livingOnly(
    { ...reading, claims: [...reading.claims, ...listed] },
    pages,
    labelled
  )
  const { lead, isMainRead } = leadOf(alive, pages)
  const event = lead && EVENT_OF[lead.kind]
  if (!lead || !event) return null
  const leadText =
    pages.find(({ number }) => number === lead.source)?.paragraphs[
      lead.paragraph - 1
    ] ?? ''
  const verified = [
    lead,
    ...alive.claims
      .filter(
        (claim) => claim.quote !== lead.quote || claim.value !== lead.value
      )
      .flatMap((claim) => verifyClaim(claim, pages, leadText) ?? [])
      .filter((claim) => ofEpisode(claim, lead, pages)),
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
  const cast = oneVoiceEach(toClaims(verified, work, season, pages))
  const facts: ReportedFacts = {
    ...labelled,
    deceased,
    events: [...new Set([event, ...others, ...grave])],
    work,
    season,
    relation: said?.replace(/^spin-?off$/, 'spin-off') ?? null,
    // An episode is named by its own claim: a title claim may be another's.
    eventName:
      event === 'new-episode'
        ? lead.value
        : (of('title')?.value ?? (event === 'new-manga' ? lead.value : null)),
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
      ...cast.claims,
      // The reader sees no video link; the rules found the page's own.
      ...(of('trailer')
        ? labelled.claims.filter(({ kind }) => kind === 'trailer')
        : []),
    ],
  }
  const conflicts = [
    ...new Set([
      ...labelled.conflicts,
      ...cast.conflicts,
      ...clashesOf(facts, labelled),
      ...figureClashes(pages),
    ]),
  ]
  return {
    facts: { ...facts, conflicts },
    // A page of another work confirms nothing of ours.
    isMainRead: isMainRead && isOfWork(lead, pages, labelled),
  }
}
