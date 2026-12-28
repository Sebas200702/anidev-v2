/**
 * The date of a claim against the words of its quote.
 *
 * @module domains/news/utils/source-claims/dated
 */
import { readDates } from '@ai/agents/news-writer/check-draft'
import { DATE_VALUE, saysAsMuch } from '@news/utils/story-input/dates'

const SEASONS = /\b(winter|spring|summer|fall|autumn) (?:of )?(20\d\d)\b/gi

/** Every date of the text as we write them; ISO forms included. */
const datesIn = (text: string): string[] => {
  const pad = (part: number) => String(part).padStart(2, '0')
  return [
    ...readDates(text).dates.map(({ year, month, day }) =>
      [year ?? '-', pad(month), ...(day ? [pad(day)] : [])].join('-')
    ),
    ...[...text.matchAll(SEASONS)].map(
      ([, season, year]) =>
        `${year}-${season.toLowerCase().replace('autumn', 'fall')}`
    ),
    ...(text.match(/\b20\d\d\b/g) ?? []),
  ]
}

const SEASON_OF = ['winter', 'spring', 'summer', 'fall']

/** A model may write "fall 2027" as a month of it: the page's word stands. */
const seasonSaid = (value: string, said: string[]): string | null => {
  const [, year, month] = /^(\d{4})-(\d\d)$/.exec(value) ?? []
  const season = `${year}-${SEASON_OF[Math.ceil(Number(month) / 3) - 1]}`
  return said.includes(season) ? season : null
}

/** The value as far as the quote gives it: a year it lacks is left out. */
export const datedValue = (value: string, quote: string): string | null => {
  if (!DATE_VALUE.test(value)) return null
  const said = datesIn(quote)
  if (said.some((date) => saysAsMuch(date, value))) return value
  const yearless = `-${value.slice(4)}`
  const isYearless =
    /^\d{4}-\d\d/.test(value) && said.some((date) => saysAsMuch(date, yearless))
  return isYearless ? yearless : seasonSaid(value, said)
}
