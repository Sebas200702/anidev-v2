/**
 * What the places say, line by line, ready to be compared with a sentence.
 *
 * @module domains/news/utils/support/lines
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import {
  HEDGES,
  isNegated,
  plain,
} from '@news/utils/source-claims/stands-words'
import { without } from '@news/utils/source-claims/strip'
import { wordsOf } from '@news/utils/source-claims/words'
import { clausesOf } from './clauses'
import type { Clause, Place } from './types'

export interface Line {
  place: string
  words: Set<string>
  clauses: Clause[]
  isNegated: boolean
  hedges: boolean[]
}

const BARE_DAY = new RegExp(
  [
    String.raw`\b((?:January|February|March|April|May|June|July|August|`,
    String.raw`September|October|November|December) \d{1,2})\b(?!,? \d{4}|\d)`,
  ].join(''),
  'g'
)
const DAY_MS = 86_400_000

/** `December 27` on a page of that week: the year nearest to its day. */
export const withYears = (text: string, date?: string): string => {
  const written = Date.parse(date ?? '')
  if (Number.isNaN(written)) return text
  const year = new Date(written).getUTCFullYear()
  return text.replace(BARE_DAY, (day) => {
    const [near] = [year - 1, year, year + 1]
      .map((y) => ({
        y,
        away: Math.abs(Date.parse(`${day}, ${y} UTC`) - written) / DAY_MS,
      }))
      .sort((a, b) => a.away - b.away)
    return `${day}, ${near.y}`
  })
}

export const hedgesIn = (text: string) =>
  HEDGES.map((hedge) => hedge.test(text))

const YET = /\byet to\b/i
export const isDenied = (text: string) => isNegated(text) || YET.test(text)

const BRACKETS = /\(([^)]*)\)/g

/** One subject that goes on is one clause more, whole. */
const merged = (clauses: Clause[]): Clause[] =>
  clauses.flatMap((clause, at) => {
    const next = clauses.slice(at + 1)
    const end = next.findIndex(({ isCarried }) => !isCarried)
    const run = end < 0 ? next : next.slice(0, end)
    if (!run.length || clause.isCarried) return []
    const all = [clause, ...run]
    return [
      {
        text: all.map(({ text }) => text).join(' '),
        names: clause.names,
        acts: all.flatMap(({ acts }) => acts),
        dates: all.flatMap(({ dates }) => dates),
        content: all.flatMap(({ content }) => content),
      },
    ]
  })

/** What stands in brackets is said of the last name before them, that day. */
const noted = (before: Clause[], notes: Clause[]): Clause[] => {
  const last = before.findLast(({ names }) => names.length > 0)
  return notes.map((note) => ({
    text: note.text,
    names: [...(last?.names ?? []), ...note.names],
    acts: [...(last?.acts ?? []), ...note.acts],
    dates: [...before.flatMap(({ dates }) => dates), ...note.dates],
    content: [...(last?.content ?? []), ...note.content],
  }))
}

const lineOf = (place: Place, text: string, titles: string[]): Line => {
  const said = without(text, titles)
  const outside = clausesOf(said.replace(BRACKETS, ' '), 1)
  const inside = [...said.matchAll(BRACKETS)].flatMap(({ 1: note, index }) =>
    noted(clausesOf(said.slice(0, index), 1), clausesOf(note, 1))
  )
  return {
    place: place.id,
    words: new Set(wordsOf(text).map(plain)),
    clauses: [...outside, ...merged(outside), ...inside],
    isNegated: isDenied(said),
    hedges: hedgesIn(said),
  }
}

export const linesOf = (places: readonly Place[], titles: string[]): Line[] =>
  places.flatMap((place) =>
    piecesOf([withYears(place.text, place.date)]).map((text) =>
      lineOf(place, text, titles)
    )
  )
