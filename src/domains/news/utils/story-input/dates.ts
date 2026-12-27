/**
 * The scraper's date values: when two agree, and how to write one. A value
 * starting with `--` has no year, and none is ever guessed.
 *
 * @module domains/news/utils/story-input/dates
 */
export const DATE_VALUE =
  /^(\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?|-winter|-spring|-summer|-fall)?|--(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)$/

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const SEASONS = ['winter', 'spring', 'summer', 'fall']

const parts = (value: string) => {
  const isYearless = value.startsWith('--')
  const [year, part, day] = (
    isYearless ? `0000${value.slice(1)}` : value
  ).split('-')
  return { year: isYearless ? null : year, part, day }
}

/** First and last day a value covers, as sortable text, without a year. */
const span = (value: string): [string, string] => {
  const { part, day } = parts(value)
  if (day) return [`${part}-${day}`, `${part}-${day}`]
  const season = SEASONS.indexOf(part)
  const first = season >= 0 ? season * 3 + 1 : Number(part ?? 1)
  const last = season >= 0 ? first + 2 : Number(part ?? 12)
  const pad = (month: number) => String(month).padStart(2, '0')
  return [`${pad(first)}-01`, `${pad(last)}-31`]
}

export const overlaps = (a: string, b: string): boolean => {
  const [mine, theirs] = [parts(a).year, parts(b).year]
  if (mine && theirs && mine !== theirs) return false
  const [from, to] = span(a)
  const [start, end] = span(b)
  return from <= end && start <= to
}

/** Does the first value give all that the second one says? */
export const saysAsMuch = (given: string, said: string): boolean =>
  given === said ||
  given.startsWith(`${said}-`) ||
  (said.startsWith('--') && given.slice(4).startsWith(said.slice(1)))

export const writtenDate = (value: string): string => {
  const { year, part, day } = parts(value)
  if (!part) return String(year)
  if (SEASONS.includes(part)) return `${part} ${year}`
  const month = MONTHS[Number(part) - 1]
  if (!day) return year ? `${month} ${year}` : month
  return year ? `${month} ${Number(day)}, ${year}` : `${month} ${Number(day)}`
}
