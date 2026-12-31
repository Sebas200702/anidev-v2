/**
 * Time counted from the day of writing: an article is read later, so it stands
 * only where a verified date and the calendar make it true today.
 *
 * @module domains/news/utils/source-claims/relative-time
 */
import type { StoryInput } from '@news/utils/story-input'

/** Nothing a date says can prove these. */
const NEVER = new RegExp(
  [
    String.raw`\b(?:recently|soon|currently|today|tonight|yesterday|tomorrow|`,
    String.raw`right now|now (?:airing|streaming|continu\w*|available|playing)|`,
    String.raw`(?:this|next|last) (?:week(?:end)?|season|spring|summer|fall|`,
    String.raw`autumn|winter)|last (?:month|year))\b`,
  ].join(''),
  'i'
)
const NAMED = /\b(later )?(this|next) (year|month)\b/i
const UPCOMING = /\bupcoming\b/i
const PLANNED = /\b(?:will|plans?|planning|set to|slated|scheduled)\b/i
const YEARS = /\b20\d\d\b/g

type Told = Pick<StoryInput, 'claims'> &
  Partial<Pick<StoryInput, 'catalogDates'>>

/** ISO prefixes: `2027`, `2027-04`, `2027-fall`, `2027-04-03`. */
const datesOf = ({ claims, catalogDates = [] }: Told): string[] =>
  [
    ...claims.flatMap((claim) => (claim.kind === 'date' ? [claim.date] : [])),
    ...catalogDates,
  ].map(({ value }) => value)

export const isWrongTime = (
  text: string,
  story: Told,
  today = new Date()
): boolean => {
  if (NEVER.test(text)) return true
  const now = today.toISOString().slice(0, 10)
  // Planned for a year that is over.
  const years = text.match(YEARS) ?? []
  const isPast = years.length > 0 && years.every((y) => y < now.slice(0, 4))
  if (isPast && PLANNED.test(text)) return true
  const dates = datesOf(story)
  /** A date not yet past, as precise as it is given. */
  const isAhead = (value: string) =>
    value >= now.slice(0, /^\d{4}-\d/.test(value) ? value.length : 4)
  if (UPCOMING.test(text) && !dates.some(isAhead)) return true
  const [, isLater, which, unit] = NAMED.exec(text) ?? []
  if (!unit) return false
  const when = new Date(today)
  if (which.toLowerCase() === 'next') {
    if (unit === 'year') when.setUTCFullYear(when.getUTCFullYear() + 1)
    else when.setUTCMonth(when.getUTCMonth() + 1, 1)
  }
  const wanted = when.toISOString().slice(0, unit === 'year' ? 4 : 7)
  return !dates.some(
    (value) => value.startsWith(wanted) && (!isLater || isAhead(value))
  )
}
