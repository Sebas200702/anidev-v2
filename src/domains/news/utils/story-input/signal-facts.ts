/**
 * Reads the facts the scraper writes. Only values of the expected shape come
 * through, so no sentence of a source reaches the writer. Signals stored
 * before the event and the date roles existed carry neither.
 *
 * @module domains/news/utils/story-input/signal-facts
 */
import { DATE_VALUE } from './dates'
import { plainLine } from './plain'
import {
  DATE_ROLES,
  type DatedFact,
  type DateRole,
  NEWS_EVENTS,
  type Song,
} from './types'

const TRAILER = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/
/** `Role: Name`, both short, the name starting in upper case. */
const CREDIT = /^[\p{Lu}][^:.!?"]{0,39}: \p{Lu}[^:!?"]{0,39}$/u
/** A cast name of a headline. */
const NAME = /^\p{Lu}[\p{L}'’. -]{1,39}$/u
const SEASON = /^([1-9]\d?|final)$/
/** A proper name: no address and no handle. */
const UNSAFE = /[<>@]|https?:|www\./i
const TIME =
  /^\d{1,2}(:\d\d)?( ?[ap]\.?m\.)? (JST|EST|EDT|PST|PDT|GMT|UTC|CET)$/
const PART = /^(part|cour) [1-9]$/
const REGION =
  /^(worldwide|globally|outside(?: of)? Japan|in (Japan|North America|Southeast Asia|Latin America|Asia))?$/i

/** Values with markup are dropped, not repaired: no fact holds any. */
const strings = (value: unknown, limit: number): string[] =>
  Array.isArray(value)
    ? value
        .filter(
          (item): item is string =>
            typeof item === 'string' && !/[<>]/.test(item)
        )
        .map((item) => plainLine(item))
        .filter((item) => item.length > 0)
        .slice(0, limit)
    : []

const name = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string' || UNSAFE.test(value)) return null
  const line = plainLine(value, max + 1)
  return line.length > 0 && line.length <= max ? line : null
}

const datedFact = (item: string): DatedFact[] => {
  const [role, value = '', subject = '', time = ''] = item.split('|')
  const about = name(subject, 140)
  return DATE_ROLES.includes(role as DateRole) &&
    DATE_VALUE.test(value) &&
    about
    ? [
        {
          role: role as DateRole,
          value,
          subject: about,
          ...(TIME.test(time) && { time }),
        },
      ]
    : []
}

const songFact = (item: string): Song[] => {
  const [who = '', what = '', kind = ''] = item.split('|')
  const artist = name(who, 60) ?? ''
  const song = name(what, 60) ?? ''
  const slot = /^(opening|ending|insert)$/.test(kind) ? kind : ''
  return artist || song ? [{ artist, song, slot }] : []
}

const streamed = (item: string) => {
  const [who = '', region = ''] = item.split('|')
  const service = name(who, 30)
  return service && REGION.test(region) ? [{ service, region }] : []
}

export const readSignalFacts = (facts: unknown) => {
  const raw = (facts ?? {}) as Record<string, unknown>
  const credits = (value: unknown, isCast = false) =>
    strings(value, 30).filter(
      (item) => CREDIT.test(item) || (isCast && NAME.test(item))
    )
  const season = String(raw.eventSeason ?? '')
  const events = strings(raw.events, 14)
  return {
    events: NEWS_EVENTS.filter((event) => events.includes(event)),
    work: name(raw.eventWork, 120),
    season: SEASON.test(season) ? season : null,
    eventName: name(raw.eventName, 100),
    announcedBy: name(raw.announcedBy, 60),
    part: PART.test(String(raw.eventPart)) ? String(raw.eventPart) : null,
    nativeTitle: name(raw.nativeTitle, 80),
    studio: name(raw.studio, 40),
    streaming: strings(raw.streaming, 4).flatMap(streamed),
    licensor: name(raw.licensor, 40),
    dates: strings(raw.dated, 8).flatMap(datedFact),
    songs: strings(raw.songs, 4).flatMap(songFact),
    hasUnnamedSongs: raw.unnamedSongs === true,
    cast: credits(raw.cast, true),
    staff: credits(raw.staff),
    titles: strings(raw.titles, 4).filter((title) => title.length <= 120),
    trailerId:
      (typeof raw.trailerUrl === 'string' &&
        TRAILER.exec(raw.trailerUrl)?.[1]) ||
      null,
  }
}
