/**
 * The facts as the writer reads them, each date with what it dates.
 *
 * @module domains/news/utils/story-input/sentences
 */
import { writtenDate } from './dates'
import type {
  DatedFact,
  DateRole,
  NewsEvent,
  ReportedFacts,
  Song,
} from './types'

const ROLE_LABELS: Record<DateRole, string> = {
  premiere: 'Premiere date',
  broadcast: 'Broadcast start date',
  film: 'Film release date',
  stream: 'Streaming start date',
  event: 'Date of an event',
  release: 'Book or disc release date',
  announcement: 'Date of the announcement',
}

const seasonOf = (work: string, season: string | null) => {
  if (season === 'final') return `the final season of ${work}`
  return season ? `season ${season} of ${work}` : `a new season of ${work}`
}

type Of = (work: string, season: string | null) => string

const EVENTS: Record<NewsEvent, Of> = {
  death: (work) => `${work} has died`,
  'new-season': (work, season) => `${seasonOf(work, season)} was announced`,
  'new-title': (work, season) =>
    `${season ? seasonOf(work, season) : work} has a new title`,
  'new-anime': (work) => `a new anime of ${work} was announced`,
  film: (work) => `a new film of ${work} was announced`,
  'new-manga': (work) =>
    `a new manga or novel connected to ${work} is starting`,
  ending: (work, season) =>
    season ? `${seasonOf(work, season)} has ended` : `${work} is ending`,
  delay: (work) => `${work} was delayed`,
  premiere: (work) => `a premiere date was given for ${work}`,
  stream: (work) => `streaming plans were given for ${work}`,
  trailer: (work) => `a trailer or promotional video of ${work} came out`,
  music: (work) => `theme song news of ${work} came out`,
  cast: (work) => `new cast members of ${work} were announced`,
  staff: (work) => `staff members of ${work} were announced`,
  license: (work) => `${work} was licensed by a publisher`,
  business: (work) => `business news of ${work} came out`,
}

export const eventSentence = (
  event: NewsEvent,
  work: string,
  season: string | null
) => {
  const text = EVENTS[event](work, season)
  return `${text[0].toUpperCase()}${text.slice(1)}.`
}

export const songSentence = ({ artist, song, slot }: Song) => {
  const kind = slot ? `${slot[0].toUpperCase()}${slot.slice(1)}` : 'Theme'
  const named = song ? `${kind} song: "${song}"` : `${kind} song`
  return `${named}${artist ? ` by ${artist}` : ''}.`
}

export const dateSentence = ({ role, value, subject, time }: DatedFact) => {
  const when = [writtenDate(value), time].filter(Boolean).join(', ')
  return `${ROLE_LABELS[role]} (${subject}): ${when.replace(/\.$/, '')}.`
}

/** `support` is what stays true without the headline; `null` when nothing. */
export interface Reported {
  text: string
  support: string | null
}

const same = (text: string): Reported => ({ text, support: text })

export const reportedFacts = (facts: ReportedFacts): Reported[] => {
  const { events, work, season, eventName, announcedBy } = facts
  const [news, ...also] = events
  return [
    ...(news && work
      ? [
          {
            text: `The news: ${eventSentence(news, work, season)}`,
            support: null,
          },
          ...also.map((event) => ({
            text: `Also: ${eventSentence(event, work, season)}`,
            support: null,
          })),
        ]
      : []),
    ...(eventName ? [same(`New title: "${eventName}".`)] : []),
    ...(announcedBy ? [same(`Announced by: ${announcedBy}.`)] : []),
    ...(facts.licensor ? [same(`Licensed by: ${facts.licensor}.`)] : []),
    ...(facts.part ? [same(`Part: ${facts.part}.`)] : []),
    ...facts.dates.map((date) => ({
      text: dateSentence(date),
      // The subject is the headline's work; only the date stands alone.
      support: dateSentence({ ...date, subject: 'the news' }),
    })),
    ...(facts.studio ? [same(`Studio: ${facts.studio}.`)] : []),
    ...facts.streaming.map(({ service, region }) =>
      same(`Streaming: ${service}${region ? ` (${region})` : ''}.`)
    ),
    ...facts.songs.map((song) => same(songSentence(song))),
    ...facts.cast.map((credit) => same(`Cast credit: ${credit}.`)),
    ...facts.staff.map((credit) => same(`Staff credit: ${credit}.`)),
    ...(facts.trailerId ? [same('A trailer video was published.')] : []),
    ...(facts.nativeTitle ? [same(`Native title: ${facts.nativeTitle}.`)] : []),
    ...facts.titles
      .filter((t) => t !== work)
      .map((t) => same(`Name quoted by the news: "${t}".`)),
  ]
}
