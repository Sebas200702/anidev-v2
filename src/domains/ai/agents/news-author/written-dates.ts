/**
 * The claims give dates as `2027-fall`; in the article they are words.
 *
 * @module domains/ai/agents/news-author/written-dates
 */
const SEASON = /\b(20\d\d)-(spring|summer|fall|winter)\b/gi
const DAY = /\b(20\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g

const month = (number: string) =>
  new Date(Date.UTC(2000, Number(number) - 1)).toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  })

export const withWrittenDates = (text: string): string =>
  text
    .replace(SEASON, (_, year, season) => `${season.toLowerCase()} ${year}`)
    .replace(DAY, (_, y, m, d) => `${month(m)} ${Number(d)}, ${y}`)
