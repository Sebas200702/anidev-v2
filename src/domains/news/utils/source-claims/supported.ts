/**
 * The strict check, for a headline: it has to name a verified value, and hold
 * nothing beside such values but the ordinary words of the news they tell and
 * the words of the writer's input lines and of the pages it read.
 *
 * @module domains/news/utils/source-claims/supported
 */
import type { Claim, StoryInput } from '@news/utils/story-input'
import { writtenDate } from '@news/utils/story-input/dates'
import { ordinaryWords } from './ordinary'
import { holds, wordsOf } from './words'

export type Told = Pick<
  StoryInput,
  | 'claims'
  | 'events'
  | 'work'
  | 'subject'
  | 'season'
  | 'relation'
  | 'eventName'
  | 'licensor'
  | 'announcedBy'
> &
  Partial<Pick<StoryInput, 'aliases' | 'nativeTitle' | 'catalogDates'>> & {
    input?: Lines
  }

/** What the writer was given. */
export interface Lines {
  facts: { text: string }[]
  catalog: { text: string }[]
}

/** A headline may not negate with a word it only found in a line. */
const NEGATIONS = new Set(['not', 'no', 'never', 'without'])

export const termsOf = (claim: Claim): string[] => {
  if (claim.kind === 'date') return [writtenDate(claim.date.value)]
  if (claim.kind === 'song') return [claim.song.song, claim.song.artist]
  if (claim.kind === 'stream') return [claim.service]
  if (claim.kind === 'trailer') return []
  return [claim.text.split(': ').at(-1) as string]
}

/** News of these is a value; of the others, the work itself. */
const OF_VALUES = ['cast', 'staff', 'music', 'premiere', 'stream', 'license']

const ORDINALS = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth']
export const seasonNames = (season: string | null) => {
  if (!season) return []
  if (season === 'final') return ['final season']
  const ordinal = ORDINALS[Number(season)]
  return [`season ${season}`, ...(ordinal ? [`${ordinal} season`] : [])]
}

/** What else code found on the pages: allowed, but no news by itself. */
export const besides = (claim: Claim): string[] => {
  const { outlets } = claim
  if (claim.kind === 'stream') return [...outlets, claim.region]
  if (claim.kind === 'date') {
    const day = writtenDate(claim.date.value).replace(/,? \d{4}$/, '')
    return [...outlets, claim.date.subject, day]
  }
  if (claim.kind === 'cast' || claim.kind === 'staff') {
    return [...outlets, claim.text.split(': ').slice(0, -1).join(' ')]
  }
  return outlets
}

const isTerm = (term: string | null): term is string => !!term

export const unsupported = (
  sentences: string[],
  story: Told,
  /** Paragraphs of the pages the draft was written from. */
  pages: readonly string[] = []
): string[] => {
  const names = [story.work, story.subject].filter(isTerm)
  const isOfWork = !OF_VALUES.includes(story.events[0])
  const terms = [
    ...story.claims.flatMap(termsOf),
    story.eventName,
    story.licensor,
    ...(isOfWork ? names : []),
  ].filter(isTerm)
  const covered = [
    ...terms,
    ...names,
    ...names.flatMap((name) =>
      seasonNames(story.season).map((s) => `${name} ${s}`)
    ),
    ...seasonNames(story.season),
    ...story.claims.flatMap(besides),
    story.relation,
    story.announcedBy,
  ]
    .filter(isTerm)
    .map((term) => wordsOf(term).join(' '))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  const ordinary = ordinaryWords(story)
  const { facts = [], catalog = [] } = story.input ?? {}
  for (const text of [...[...facts, ...catalog].map((l) => l.text), ...pages]) {
    for (const word of wordsOf(text)) {
      if (!NEGATIONS.has(word)) ordinary.add(word)
    }
  }
  const saysMore = (text: string) => {
    let left = ` ${wordsOf(text).join(' ')} `
    for (const term of covered) left = left.split(` ${term} `).join(' | ')
    return left
      .split(' ')
      .some((word) => word && word !== '|' && !ordinary.has(word))
  }
  return sentences.filter(
    (text) => !terms.some((term) => holds(text, term)) || saysMore(text)
  )
}
