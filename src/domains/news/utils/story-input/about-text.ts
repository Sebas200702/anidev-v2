/**
 * The facts about the work, one short sentence each.
 *
 * @module domains/news/utils/story-input/about-text
 */
import { aboutValue } from './about'
import type { AboutKind, ReportedFacts } from './types'
import { joined, onDate } from './words'

/** How a series ends: the news itself, when it is told. */
export const endingOf = ({ about }: Pick<ReportedFacts, 'about'>) => {
  const volume = aboutValue(about, 'lastVolume')
  const chapter = aboutValue(about, 'lastChapter')
  return {
    last: chapter ? `chapter ${chapter}` : volume && `volume ${volume}`,
    isMainStory: aboutValue(about, 'ends') === 'main story',
  }
}

/** The new facts of an ending its first sentence does not hold. */
export const lengthLines = ({
  about,
  events,
  season,
}: ReportedFacts): string[] => {
  if (season) return []
  const volume = aboutValue(about, 'lastVolume')
  return events[0] === 'ending' && volume && aboutValue(about, 'lastChapter')
    ? [`its last volume is volume ${volume}`]
    : []
}

type Of = (kind: AboutKind) => string[]
/** A sentence of the values given; `null` without them. */
type Line = (name: string, of: Of) => string | null | undefined

/** One sentence about one value, when there is one. */
const line =
  (kind: AboutKind, tell: (name: string, value: string) => string): Line =>
  (name, of) =>
    of(kind)[0] && tell(name, of(kind)[0])

const PERSON: Line[] = [
  line('died', (name, date) => `${name} died ${onDate(date)}`),
  line('age', (name, age) => `${name} was ${age} years old`),
  (name, of) =>
    of('knownFor').length > 0
      ? `${name} is known for ${joined(of('knownFor'))}`
      : null,
]

const authors: Line = (name, of) => {
  const people = of('author')
  if (people.length === 0) return null
  return `the ${people.length > 1 ? 'authors' : 'author'} of ${name} ${people.length > 1 ? 'are' : 'is'} ${joined(people)}`
}

const publisher: Line = (name, of) => {
  const [[house], [imprint]] = [of('publisher'), of('imprint')]
  if (!house) return imprint && `the imprint of ${name} is ${imprint}`
  return `${house} publishes ${name}${imprint ? ` under the ${imprint} imprint` : ''}`
}

const start: Line = (name, of) => {
  const [[date], [website]] = [of('started'), of('website')]
  if (!date) return null
  return `${name} started ${onDate(date)}${website ? ` on the website ${website}` : ''}`
}

const channels: Line = (name, of) => {
  const all = of('channel')
  if (all.length === 0) return null
  return `the television ${all.length > 1 ? 'channels' : 'channel'} of ${name} ${all.length > 1 ? 'are' : 'is'} ${joined(all)}`
}

/** Of the printed work: beside news of its anime they date the wrong thing. */
const PRINT: Line[] = [
  publisher,
  line('magazine', (name, where) => `the magazine of ${name} is ${where}`),
  start,
]
const WORK: Line[] = [
  authors,
  line('authorOf', (_, earlier) => `the author also wrote ${earlier}`),
  line('illustrator', (name, who) => `the illustrator of ${name} is ${who}`),
  ...PRINT,
  channels,
  line('episodes', (name, count) => `${name} has ${count} episodes`),
]

const PRINT_NEWS = ['ending', 'new-manga', 'license', 'delay']

/** Is the news of an anime, whatever it adapts? */
export const isAnimeNews = ({
  events,
  medium,
  season,
}: Pick<ReportedFacts, 'events' | 'medium' | 'season'>): boolean =>
  season !== null ||
  /^(anime|film|movie|series)$/.test(medium ?? '') ||
  !PRINT_NEWS.includes(events[0])

export const aboutLines = (facts: ReportedFacts): string[] => {
  const { about, eventName, events, work } = facts
  if (!work) return []
  // What the page tells is of the new work, whose name it did not give.
  if (facts.relation === 'spin-off' && !eventName) return []
  const of: Of = (kind) =>
    about.filter((fact) => fact.kind === kind).map(({ value }) => value)
  const title = events[0] === 'new-manga' ? (eventName ?? work) : work
  const known = isAnimeNews(facts)
    ? WORK.filter((tell) => !PRINT.includes(tell))
    : WORK
  const told = events[0] === 'death' ? PERSON : known
  return told.flatMap((tell) => tell(title, of) || [])
}
