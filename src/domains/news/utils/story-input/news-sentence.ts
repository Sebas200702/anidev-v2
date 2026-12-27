/**
 * The news in one sentence, built from the facts present: its number, season
 * and relation are theirs, never those of the event's name.
 *
 * @module domains/news/utils/story-input/news-sentence
 */
import { endingOf } from './about-text'
import { claimText } from './claim-text'
import { writtenDate } from './dates'
import type {
  Claim,
  DatedFact,
  DateRole,
  NewsEvent,
  ReportedFacts,
} from './types'

const capital = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}`

/** `part 2 of season 3 of Foo`. */
const subjectOf = ({ part, season, medium, work }: ReportedFacts) => {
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

const VERBS: Partial<Record<DateRole, string>> = {
  premiere: 'premieres',
  broadcast: 'starts airing',
  film: 'opens in theaters',
  stream: 'starts streaming',
}

const startText = ({ role, value }: DatedFact) =>
  `${VERBS[role]} ${/-\d\d-\d\d$/.test(value) ? 'on' : 'in'} ${writtenDate(value)}`

const list = (values: Claim[]) => values.map(claimText).join(', ')

const castText = (subject: string, values: Claim[]) => {
  if (values.length > 1) {
    const names = values.map((v) => claimText(v).replace('cast: ', ''))
    return `${values.length} cast members of ${subject} were announced: ${names.join(', ')}`
  }
  const [character, actor] = claimText(values[0])
    .replace('cast: ', '')
    .split(' as ')
    .reverse()
  return actor
    ? `${actor} joins the cast of ${subject} as ${character}`
    : `${character} joins the cast of ${subject}`
}

const mangaText = ({ eventName, work, relation, medium }: ReportedFacts) => {
  const kind = medium ?? 'manga'
  if (relation !== 'spin-off') return `the ${kind} "${eventName}" is starting`
  const name = eventName && eventName !== work ? `, "${eventName}",` : ''
  return `a spin-off ${kind} of ${work}${name} was announced`
}

type Tell = (facts: ReportedFacts, subject: string, values: Claim[]) => string

const plainList: Tell = (_, subject, values) =>
  `announced for ${subject}: ${list(values)}`

const TELL: Record<NewsEvent, Tell> = {
  death: ({ work }) => `${work} has died`,
  'new-season': (facts) => `${announced(facts, 'season')} was announced`,
  'new-anime': (facts) => `${announced(facts, 'anime')} was announced`,
  film: (facts) => `${announced(facts, 'film')} was announced`,
  'new-title': ({ eventName }, subject) =>
    `${subject} will be titled "${eventName}"`,
  'new-manga': mangaText,
  ending: (facts, subject) => {
    const { last, isMainStory } = endingOf(facts)
    if (!last) return `the end of ${subject} was announced`
    return `${isMainStory ? 'the main story of ' : ''}${subject} ends with ${last}`
  },
  delay: (_, subject) => `${subject} was delayed`,
  license: ({ licensor }, subject) => `${licensor} licensed ${subject}`,
  trailer: (_, subject) =>
    `a trailer or promotional video of ${subject} was published`,
  premiere: (_, subject, values) =>
    `${subject} ${values
      .flatMap((v) => (v.kind === 'date' ? [startText(v.date)] : []))
      .join(', ')}`,
  cast: (_, subject, values) => castText(subject, values),
  music: (_, subject, values) => `theme music of ${subject}: ${list(values)}`,
  staff: plainList,
  stream: plainList,
  business: plainList,
}

/** @param values - The claims the news is made of, see `newsValues`. */
export const newsSentence = (facts: ReportedFacts, values: Claim[]): string =>
  `${capital(TELL[facts.events[0]](facts, subjectOf(facts), values))}.`
