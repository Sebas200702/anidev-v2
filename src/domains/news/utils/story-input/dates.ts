/**
 * The scraper's date values: when two agree, and how to write one.
 *
 * @module domains/news/utils/story-input/dates
 */
export const DATE_VALUE =
  /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?|-winter|-spring|-summer|-fall)?$/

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

/** First and last day a value covers, as sortable text. */
const span = (value: string): [string, string] => {
  const [year, part, day] = value.split('-')
  if (day) return [value, value]
  const season = SEASONS.indexOf(part)
  const first = season >= 0 ? season * 3 + 1 : Number(part ?? 1)
  const last = season >= 0 ? first + 2 : Number(part ?? 12)
  const pad = (month: number) => String(month).padStart(2, '0')
  return [`${year}-${pad(first)}-01`, `${year}-${pad(last)}-31`]
}

export const overlaps = (a: string, b: string): boolean => {
  const [from, to] = span(a)
  const [start, end] = span(b)
  return from <= end && start <= to
}

export const writtenDate = (value: string): string => {
  const [year, part, day] = value.split('-')
  if (!part) return year
  if (SEASONS.includes(part)) return `${part} ${year}`
  const month = MONTHS[Number(part) - 1]
  return day ? `${month} ${Number(day)}, ${year}` : `${month} ${year}`
}
