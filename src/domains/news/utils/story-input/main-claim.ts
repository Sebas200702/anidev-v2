/**
 * The claim the story stands on: is it there, is it news, and does anybody
 * else say the same?
 *
 * @module domains/news/utils/story-input/main-claim
 */
import { writtenDate } from './dates'
import { holdsEvent } from './held'
import { claimPhrase } from './tell'
import type {
  CatalogContext,
  Claim,
  MainClaim,
  NewsEvent,
  ReportedFacts,
} from './types'

const STARTS = ['premiere', 'broadcast', 'film', 'stream']
const isStart = (claim: Claim) =>
  claim.kind === 'date' && STARTS.includes(claim.date.role)

/** Events that are nothing without a value of their own. */
const VALUES: Partial<Record<NewsEvent, (claim: Claim) => boolean>> = {
  cast: ({ kind }) => kind === 'cast',
  staff: ({ kind }) => kind === 'staff' || kind === 'studio',
  music: ({ kind }) => kind === 'song',
  premiere: isStart,
  stream: (claim) =>
    claim.kind === 'stream' ||
    (claim.kind === 'date' && claim.date.role === 'stream'),
}
const NAMES: Partial<Record<NewsEvent, string>> = {
  cast: 'cast',
  staff: 'staff',
  music: 'a theme song',
  premiere: 'a start date',
  stream: 'streaming',
}

/** What the news of a story is made of, when it is made of values. */
export const newsValues = ({ events, claims }: ReportedFacts): Claim[] => {
  const isValue = VALUES[events[0]]
  return isValue
    ? claims.filter((claim) => claim.novelty === 'new' && isValue(claim))
    : []
}

const missing = (why: string): MainClaim => ({
  isFound: false,
  isConfirmed: false,
  why,
  terms: [],
})

const noValue = (
  event: NewsEvent,
  { claims, conflicts, work }: ReportedFacts
): MainClaim => {
  const told = `The headline tells of ${NAMES[event]}`
  const of = (novelty: Claim['novelty']) =>
    claims
      .filter((c) => c.novelty === novelty && VALUES[event]?.(c))
      .slice(0, 4)
      .map((claim) => claimPhrase(claim, work ?? ''))
      .join('; ')
  const [old, open] = [of('background'), of('unknown')]
  if (conflicts.length) return missing(conflicts.join('; '))
  if (open) return missing(`${told}; nothing says if this is new: ${open}`)
  if (old) return missing(`${told}; the sources give only what is old: ${old}`)
  return missing(`${told}, but no source gives it`)
}

/** `Only Foo says it: a; b`. */
const onlyFrom = (alone: Claim[], work: string) =>
  [...new Set(alone.map(({ outlets }) => outlets[0]))]
    .map((outlet) => {
      const own = alone.filter(({ outlets }) => outlets[0] === outlet)
      return `Only ${outlet} says it: ${own
        .slice(0, 4)
        .map((claim) => claimPhrase(claim, work))
        .join('; ')}`
    })
    .join('. ')

/** Words of a value as a draft would write them. */
const termsOf = (claim: Claim): string[] => {
  if (claim.kind === 'date') return [writtenDate(claim.date.value)]
  if (claim.kind === 'song') return [claim.song.song, claim.song.artist]
  if (claim.kind === 'stream') return [claim.service]
  return [claim.text.split(': ').at(-1) as string]
}

const NAMED: Partial<Record<NewsEvent, (f: ReportedFacts) => boolean>> = {
  'new-title': (facts) => facts.eventName !== null,
  license: (facts) => facts.licensor !== null,
  'new-episode': (facts) => facts.eventName !== null,
  'new-manga': (facts) =>
    facts.eventName !== null || facts.relation === 'spin-off',
  business: () => false,
}
const UNNAMED: Partial<Record<NewsEvent, string>> = {
  'new-title': 'The headline tells of a new title, but no source gives it',
  license: 'The headline tells of a licence without its publisher',
  'new-episode': 'The headline tells of a new episode without its title',
  'new-manga': 'The headline tells of a new manga or novel without its name',
  business: 'Business news of a studio: a person writes it',
}

export const mainClaim = (
  facts: ReportedFacts,
  context: CatalogContext | null
): MainClaim => {
  const { events, work, eventOutlets, eventName, season } = facts
  const [news] = events
  if (!news || !work) return missing('No event could be read from the headline')
  if (NAMED[news]?.(facts) === false) return missing(UNNAMED[news] ?? '')
  if (VALUES[news]) {
    const values = newsValues(facts)
    if (values.length === 0) return noValue(news, facts)
    const alone = values.filter((v) => v.outlets.length < 2 && !v.isHeld)
    return {
      isFound: true,
      isConfirmed: alone.length === 0,
      why: onlyFrom(alone, work),
      terms: (alone.length ? alone : values).flatMap(termsOf).filter(Boolean),
    }
  }
  const isConfirmed = eventOutlets.length > 1 || holdsEvent(facts, context)
  const who = eventOutlets[0]
  return {
    isFound: true,
    isConfirmed,
    why: isConfirmed
      ? ''
      : `${who ? `Only ${who} says it` : 'No two sources say the same'}, and our catalog does not hold it`,
    terms: [eventName, season && `season ${season}`, work].filter(
      (term): term is string => !!term
    ),
  }
}
