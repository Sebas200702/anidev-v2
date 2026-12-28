/**
 * Every date of a sentence must be a fact of the same role.
 *
 * @module domains/news/utils/news-meaning/dates
 */
import { readDates } from '@ai/agents/news-writer/check-draft'
import type { DatedFact, DateRole } from '@news/utils/story-input'

type Group = 'start' | 'release' | 'event' | 'announcement'

const GROUP: Record<DateRole, Group> = {
  premiere: 'start',
  broadcast: 'start',
  film: 'start',
  stream: 'start',
  release: 'release',
  event: 'event',
  announcement: 'announcement',
}

const CUES: [Group, RegExp][] = [
  [
    'start',
    /\b(scheduled|slated|due|coming|set to|set for|aired|premi[eè]res?\w*|debuts?\w*|airs?|airing|broadcast\w*|stream\w*|starts?|started|begins?|began|opens?|arrives?|launch\w*|returns?)\b/gi,
  ],
  ['release', /\b(volumes?|blu-?ray|dvd|discs?|releases? the book)\b/gi],
  [
    'event',
    /\b(event|festival|expo|stage|concert|screening|convention|died|death)\b/gi,
  ],
  ['announcement', /\b(announc\w+|revealed|confirmed)\b/gi],
]

/** How far a cue sits; one before the date weighs more than one after. */
const gapOf = (hit: RegExpExecArray, start: number, end: number) => {
  const before = start - hit.index - hit[0].length
  if (before >= 0) return before
  return hit.index >= end ? hit.index - end + 20 : null
}

const OCCASION = /\b(event|festival|expo|concert|convention)\b/i
const SEASON =
  /\b(seasons?|series|anime|film|movie|premi[eè]res?|release|scheduled|slated|airs?|debuts?|starts?|begins?)\b/i

/** Between a date and its event: `a July 2027 cast event`. */
const ITS_OWN = /^ (?:(?:cast|fan|special|talk|live|anniversary|stage) ){0,2}$/i

/**
 * What the sentence is about decides before any verb. An event named after the
 * season and its date does not make the date the event's.
 */
const subjectRole = (
  sentence: string,
  start: number,
  end: number
): Group | undefined => {
  if (/\b(volumes?|blu-?ray|dvd)\b/i.test(sentence)) return 'release'
  const occasion = OCCASION.exec(sentence)
  if (!occasion) return undefined
  if (occasion.index < start) return 'event'
  if (ITS_OWN.test(sentence.slice(end, occasion.index))) return 'event'
  const isOther = SEASON.test(sentence.slice(0, occasion.index))
  return isOther ? 'start' : 'event'
}

/** The cue closest to the date, before it or right after. */
const roleNear = (sentence: string, start: number, end: number) => {
  const subject = subjectRole(sentence, start, end)
  if (subject) return subject
  let best: { group: Group; gap: number } | undefined
  for (const [group, cue] of CUES) {
    for (const hit of sentence.matchAll(cue)) {
      const gap = gapOf(hit, start, end)
      if (gap !== null && (!best || gap < best.gap)) best = { group, gap }
    }
  }
  return best?.group
}

interface Mention {
  year?: number
  month?: number
  day?: number
  season?: string
  text: string
  start: number
}

const mentions = (sentence: string): Mention[] => {
  const { dates, rest } = readDates(sentence)
  const found: Mention[] = [...dates]
  const loose =
    /\b(?:(winter|spring|summer|fall) (20\d\d)|(?:in|for|during) (?:the year )?(20\d\d))\b/gi
  for (const match of rest.matchAll(loose)) {
    const [text, season, year, alone] = match
    found.push({
      year: Number(year ?? alone),
      season: season?.toLowerCase(),
      text,
      start: match.index,
    })
  }
  return found
}

/** A draft may say less than the fact, never more. */
const covers = ({ value }: DatedFact, said: Mention) => {
  const yearless = value.startsWith('--')
  const [year, part, day] = (yearless ? `0000${value.slice(1)}` : value).split(
    '-'
  )
  if (said.year && (yearless || Number(year) !== said.year)) return false
  if (said.season) return part === said.season
  if (said.month && Number(part) !== said.month) return false
  return !said.day || Number(day) === said.day
}

/** @returns Whether the only facts with this date are of an event. */
export const isOnlyEventDate = (text: string, facts: DatedFact[]): boolean =>
  mentions(text).some((said) => {
    const own = facts.filter((fact) => covers(fact, said))
    return own.length > 0 && own.every(({ role }) => role === 'event')
  })

/** @returns The dates of the sentence no fact gives with that meaning. */
export const wrongDates = (sentence: string, facts: DatedFact[]): string[] =>
  mentions(sentence)
    .filter((said) => {
      const near = roleNear(sentence, said.start, said.start + said.text.length)
      // "announced for 2027" dates the start, "announced on December 23" not.
      const isAhead = /^(for|in) /i.test(said.text)
      const role = near === 'announcement' && isAhead ? 'start' : near
      return !facts.some(
        (fact) => GROUP[fact.role] === role && covers(fact, said)
      )
    })
    .map((said) => said.text)
