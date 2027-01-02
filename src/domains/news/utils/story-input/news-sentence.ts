/**
 * The news in one sentence, built from the facts present: its number, season
 * and relation are theirs, never those of the event's name.
 *
 * @module domains/news/utils/story-input/news-sentence
 */
import { partsIn } from '@news/utils/news-meaning/parts'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { endingOf } from './about-text'
import { tellNew } from './tell'
import type { Claim, NewsEvent, ReportedFacts } from './types'
import { joined, sentence } from './words'

/** What the work's own name says already is not said again. */
const unsaidOf = ({ part, season, work }: ReportedFacts) => {
  const name = work ?? ''
  const isSeasonSaid = seasonsIn(name).some((one) => one.season === season)
  const numbers = partsIn(name)
  const isPartSaid = partsIn(part ?? '').some((one) => numbers.includes(one))
  return {
    season: isSeasonSaid ? null : season,
    part: isPartSaid ? null : part,
  }
}

/** `part 2 of season 3 of Foo`. */
const subjectOf = (facts: ReportedFacts) => {
  const { medium, work } = facts
  const { part, season } = unsaidOf(facts)
  const of =
    season === 'final' ? 'the final season' : season && `season ${season}`
  const name = medium && !of && !part ? `the ${medium} ${work}` : work
  return [part, of, name].filter(Boolean).join(' of ')
}

/** What was announced, with the relation its headline gives. */
const announced = (facts: ReportedFacts, kind: 'season' | 'anime' | 'film') => {
  const { relation, season, part, work } = facts
  if (relation?.startsWith('installment')) return `${relation} of ${work}`
  if (kind === 'season' && (season || part)) return subjectOf(facts)
  if (relation === 'spin-off') return `a spin-off ${kind} of ${work}`
  if (relation)
    return `a ${relation}${kind === 'film' ? ' film' : ''} to ${work}`
  if (kind === 'season') return `a new season of ${work}`
  return `${kind === 'anime' ? 'an' : 'a'} ${kind} of ${work}`
}

const episodeText = ({ eventName, work }: ReportedFacts) => {
  const name = eventName ? `, "${eventName}",` : ''
  return `a new episode of ${work}${name} was announced`
}

const mangaText = ({ eventName, work, relation, medium }: ReportedFacts) => {
  const kind = medium ?? 'manga'
  if (relation !== 'spin-off') return `the ${kind} "${eventName}" is starting`
  const name = eventName && eventName !== work ? `, "${eventName}",` : ''
  return `a spin-off ${kind} of ${work}${name} was announced`
}

type Tell = (facts: ReportedFacts, subject: string, values: Claim[]) => string

/** Who, what or when, each kind in its own clause. */
const told: Tell = (_, subject, values) => joined(tellNew(subject, values))

const TELL: Record<NewsEvent, Tell> = {
  death: ({ work }) => `${work} has died`,
  'new-season': (facts) => `${announced(facts, 'season')} was announced`,
  'new-anime': (facts) => `${announced(facts, 'anime')} was announced`,
  film: (facts) => `${announced(facts, 'film')} was announced`,
  'new-title': ({ eventName }, subject) =>
    `${subject} will be titled "${eventName}"`,
  'new-episode': episodeText,
  'new-manga': mangaText,
  ending: (facts, subject) => {
    // The volumes are those of the manga, not of a season.
    if (facts.season) return `${subject} comes to an end`
    const { last, isMainStory } = endingOf(facts)
    if (!last) return `the end of ${subject} was announced`
    return `${isMainStory ? 'the main story of ' : ''}${subject} ends with ${last}`
  },
  delay: (_, subject) => `${subject} was delayed`,
  license: ({ licensor }, subject) => `${licensor} licensed ${subject}`,
  trailer: ({ video = 'video' }, subject) => `${subject} gets a new ${video}`,
  premiere: (_, subject, values) =>
    joined(
      tellNew(
        subject,
        // Its hour is told apart, and "Foo season 2" is the subject already.
        values.flatMap((claim) =>
          claim.kind === 'date'
            ? [{ ...claim, date: { ...claim.date, subject, time: undefined } }]
            : []
        )
      )
    ),
  cast: told,
  music: told,
  staff: told,
  stream: told,
  business: (_, subject) => `there is business news of ${subject}`,
}

/** @param values - The claims the news is made of, see `newsValues`. */
export const newsSentence = (facts: ReportedFacts, values: Claim[]): string =>
  sentence(TELL[facts.events[0]](facts, subjectOf(facts), values))

const MAX_NAMED = 2
/** The same for a headline, where a long list of people does not fit. */
export const newsHeadline = (facts: ReportedFacts, values: Claim[]): string => {
  const [event] = facts.events
  const subject = subjectOf(facts)
  const people = values.flatMap((claim) =>
    claim.kind === event && 'text' in claim
      ? claim.text.split(': ').slice(-1)
      : []
  )
  if (people.length > MAX_NAMED) {
    const others = `${people[0]} and ${people.length - 1} more`
    if (event === 'cast') return `${others} join the cast of ${subject}`
    if (event === 'staff') return `${others} are on the staff of ${subject}`
  }
  return newsSentence(facts, values).replace(/\.$/, '')
}
