/**
 * A stored fact in the words an editor reads.
 *
 * @module domains/news/utils/review-view/readable
 */
import { DATE_VALUE, writtenDate } from '@news/utils/story-input/dates'

/** Internal values an editor has no use for. */
export const HIDDEN = new Set([
  'language',
  'datePrecisions',
  'malIds',
  'candidates',
  'eventAliases',
  'labelled',
  'reader',
])

const LABELS: Record<string, string> = {
  events: 'Event',
  eventWork: 'Work',
  eventSeason: 'Season',
  eventName: 'New title',
  announcedBy: 'Announced by',
  cast: 'Cast',
  staff: 'Staff',
  titles: 'Name quoted',
  studio: 'Studio',
  trailerUrl: 'Trailer',
  officialSite: 'Official site',
  songs: 'Theme song',
  eventRelation: 'Relation',
  eventMedium: 'Medium',
  eventPart: 'Part',
  nativeTitle: 'Native title',
  licensor: 'Licensed by',
  streaming: 'Streaming',
  deceased: 'Has died',
  background: 'Already known',
  unknown: 'Not clear if new',
}

const ABOUT: Record<string, string> = {
  authorOf: 'Also by the author',
  channel: 'Television channel',
  started: 'Started',
  lastVolume: 'Last volume',
  lastChapter: 'Last chapter',
  ends: 'What ends',
  knownFor: 'Known for',
}

/** "Vera: Emi Oka" reads as "Emi Oka as Vera". */
const credits = (kind: string, raw: unknown) =>
  [raw]
    .flat()
    .map((item) => {
      const [role, name] = String(item).split(': ')
      if (!name) return role
      return kind === 'cast' ? `${name} as ${role}` : `${name} (${role})`
    })
    .join(', ')

/** "new-anime" is our own code: an editor reads "New anime". */
const plain = (code: string) =>
  `${code[0]?.toUpperCase() ?? ''}${code.slice(1).replace(/-/g, ' ')}`

/** A dated fact reads as a sentence: what, about which work, when. */
export const readable = (
  name: string,
  raw: unknown,
  value: string
): [string, string][] => {
  if (name === 'events') {
    return [[LABELS[name], [raw].flat().map(String).map(plain).join(', ')]]
  }
  if (name === 'background' || name === 'unknown') {
    return [raw].flat().map((item) => {
      const [kind, ...rest] = String(item).split('|')
      const [[label, text]] = readable(kind, rest.join('|'), rest.join('|'))
      return [LABELS[name], `${label}: ${text}`]
    })
  }
  if (name === 'about') {
    return [raw].flat().map((item) => {
      const [kind, ...rest] = String(item).split('|')
      const text = rest.join(' ')
      return [
        ABOUT[kind] ?? plain(kind),
        DATE_VALUE.test(text) && /^(started|died)$/.test(kind)
          ? writtenDate(text)
          : text,
      ]
    })
  }
  if (name === 'cast' || name === 'staff') {
    return [[LABELS[name], credits(name, raw)]]
  }
  if (name === 'songs' || name === 'streaming') {
    return [raw]
      .flat()
      .map((item) => [
        LABELS[name],
        String(item).split('|').filter(Boolean).join(', '),
      ])
  }
  if (name !== 'dated') return [[LABELS[name] ?? name, value]]
  return [raw].flat().map((item) => {
    const [role, date = '', subject] = String(item).split('|')
    const when = DATE_VALUE.test(date) ? writtenDate(date) : date
    return ['Date', `${plain(role)} of ${subject}: ${when}`]
  })
}
