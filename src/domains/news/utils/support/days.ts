/**
 * The date behind `on Sunday` on a page that tells of something past.
 *
 * @module domains/news/utils/support/days
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'

const NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
const DAY = new RegExp(
  String.raw`\bon (${NAMES.join('|')})\b(?!,? [A-Z\d(])`,
  'g'
)
const PAST =
  /\b(?:\w+ed|began|gave|held|made|put|ran|said|sent|shown|told|was|were)\b/i
const AHEAD = /\b(?:will|would|plans?|planned|set to|slated|scheduled|every)\b/i
const FULL = /\b[A-Z][a-z]+ \d{1,2},? \d{4}\b/g
const DAY_MS = 86_400_000
const LONG = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

/**
 * For a reader and its answer: the day is worked out, so code certifies
 * nothing by it.
 * Japan may be a day ahead of the page; else it is the last one before.
 */
export const withDays = (text: string, date?: string): string => {
  const written = Date.parse(date ?? '')
  if (Number.isNaN(written)) return text
  const today = new Date(written).getUTCDay()
  return piecesOf([text]).reduce((all, piece) => {
    if (!PAST.test(piece) || AHEAD.test(piece)) return all
    const dated = piece.replace(DAY, (said, name: string) => {
      const ahead = (NAMES.indexOf(name) - today + 7) % 7
      const away = ahead > 1 ? ahead - 7 : ahead
      return `${said} (${LONG.format(written + away * DAY_MS)})`
    })
    return all.replace(piece, () => dated)
  }, text)
}

/** `December 27, 2026`, with or without its comma. */
export const fullDatesIn = (text: string): string[] =>
  (text.match(FULL) ?? []).map((day) => day.replace(',', ''))
