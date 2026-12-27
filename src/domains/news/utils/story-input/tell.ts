/**
 * Facts as normal sentences, for whoever reads the plain draft or reviews it.
 * No label of ours, and nothing the source does not say.
 *
 * @module domains/news/utils/story-input/tell
 */
import { nameKey } from './clashes'
import { overlaps } from './dates'
import type { Claim, DatedFact, DateRole, Song } from './types'
import { joined, onDate } from './words'

type Of<Kind extends Claim['kind']> = Extract<Claim, { kind: Kind }>
type Credit = Of<'cast' | 'staff' | 'studio' | 'trailer'>

/** `Emi Oka as Vera`, `Rei Abe (Art Director)`. */
const person = ({ kind, text }: Credit) => {
  const [role, name] = text.split(': ')
  if (!name) return role
  return kind === 'cast' ? `${name} as ${role}` : `${name} (${role})`
}

/** Two outlets may give one job two names: the person is told once. */
const crew = (staff: Credit[]) => {
  const jobs = new Map<string, string[]>()
  for (const { text } of staff) {
    const [role, name = role] = text.split(': ')
    const known = [...jobs.keys()].find((k) => nameKey(k) === nameKey(name))
    const own = jobs.get(known ?? name) ?? []
    jobs.set(known ?? name, name === role ? own : [...own, role])
  }
  return joined(
    [...jobs].map(([name, own]) =>
      own.length ? `${name} (${own.join(', ')})` : name
    )
  )
}

const VERBS: Record<DateRole, string | null> = {
  premiere: 'premieres',
  broadcast: 'starts airing',
  film: 'opens in theaters',
  stream: 'starts streaming',
  event: 'has an event',
  release: 'comes out',
  // The day of the news itself.
  announcement: null,
}

export const dateText = ({ role, value, subject, time }: DatedFact) =>
  VERBS[role] &&
  `${subject} ${VERBS[role]} ${onDate(value)}${time ? ` at ${time.replace(/\.$/, '')}` : ''}`

/** "Spring 2027" beside "April 2027" says nothing more. */
const finest = (claims: Of<'date'>[]) =>
  claims.filter(
    ({ date }) =>
      !claims.some(
        ({ date: other }) =>
          other.role === date.role &&
          other.value.replace(/-\D+$/, '').length >
            date.value.replace(/-\D+$/, '').length &&
          overlaps(other.value, date.value)
      )
  )

const songText = ({ artist, song, slot }: Song, subject: string) => {
  const which = slot === 'insert' ? 'insert song' : `${slot} theme song`.trim()
  if (!artist) return `"${song}" is the ${which} of ${subject}`
  return song
    ? `${artist} performs "${song}", the ${which} of ${subject}`
    : `${artist} performs the ${which} of ${subject}`
}

export const castText = (subject: string, cast: Credit[]) => {
  const [first] = cast
  const [character, actor] = first.text.split(': ')
  if (cast.length > 1) {
    return `${joined(cast.map(person))} join the cast of ${subject}`
  }
  return actor
    ? `${actor} joins the cast of ${subject} as ${character}`
    : `${character} joins the cast of ${subject}`
}

const isKind =
  <Kind extends Claim['kind']>(...kinds: Kind[]) =>
  (claim: Claim): claim is Of<Kind> =>
    (kinds as string[]).includes(claim.kind)

/** New facts, one sentence per kind, each without its full stop. */
export const tellNew = (subject: string, claims: Claim[]): string[] => {
  const cast = claims.filter(isKind('cast'))
  const staff = claims.filter(isKind('staff'))
  return [
    ...(cast.length ? [castText(subject, cast)] : []),
    ...(staff.length
      ? [`the staff of ${subject} includes ${crew(staff)}`]
      : []),
    ...claims
      .filter(isKind('studio'))
      .map(({ text }) => `the studio of ${subject} is ${text}`),
    ...claims.filter(isKind('song')).map(({ song }) => songText(song, subject)),
    ...claims
      .filter(isKind('stream'))
      .map(({ service, region }) =>
        [
          `${service} streams ${subject}`,
          region.toLowerCase().replace('japan', 'Japan'),
        ]
          .filter(Boolean)
          .join(' ')
      ),
    ...finest(claims.filter(isKind('date'))).flatMap(
      ({ date }) => dateText(date) ?? []
    ),
  ]
}

/** The names of one kind, as `the cast includes a, b and c`. */
export const includes = (people: Claim[]): string =>
  `the ${people[0].kind} includes ${joined(
    people.filter(isKind('cast', 'staff')).map(person)
  )}`

/** One fact in a few words, for an editor. */
export const claimPhrase = (claim: Claim, subject: string): string => {
  if (claim.kind === 'trailer') return 'a trailer video'
  if (claim.kind === 'cast' || claim.kind === 'staff') return person(claim)
  return tellNew(subject, [claim])[0] ?? 'the date of the announcement'
}
