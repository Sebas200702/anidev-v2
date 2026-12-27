/**
 * Dates written in Spanish, English or ISO form.
 *
 * @module domains/ai/agents/news-writer/check-draft/dates
 */
export interface DateMention {
  year?: number
  month: number
  day?: number
  text: string
  start: number
}

const ES =
  'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'
const EN =
  'january february march april may june july august september october november december'
export const MONTHS = [...ES.split(' '), ...EN.split(' '), 'setiembre']

const monthOf = (name: string) => {
  const at = MONTHS.indexOf(name.toLowerCase())
  return at === 24 ? 9 : (at % 12) + 1
}

const NAME = `(?<name>${MONTHS.join('|')})\\b`
const DAY = '(?<day>\\b(?:3[01]|[12]\\d|0?[1-9]))(?:st|nd|rd|th|º)?\\b'
const YEAR = '(?:(?:,? | de | del |, )(?<year>(?:19|20)\\d\\d))?'
const PATTERNS = [
  /\b(?<year>(?:19|20)\d\d)-(?<iso>\d\d)-(?<day>\d\d)\b/g,
  new RegExp(`${DAY}(?: de| of)? ${NAME}${YEAR}`, 'gi'),
  new RegExp(`\\b${NAME} (?:the )?${DAY}${YEAR}`, 'gi'),
  new RegExp(`\\b${NAME}${YEAR}`, 'gi'),
]

/** "may" and "march" are also verbs: alone they need a word of time. */
const TIMED = /\b(?:in|on|this|next|since|until|early|late|mid|of)[ -]$/i

const isMonthUse = (match: RegExpMatchArray, text: string) => {
  const { name, day, year } = match.groups ?? {}
  if (!name || day || year || !/^(may|march)$/i.test(name)) return true
  return /^M/.test(name) && TIMED.test(text.slice(0, match.index))
}

const mentionOf = (match: RegExpMatchArray): DateMention => {
  const { name, iso, day, year } = match.groups ?? {}
  return {
    year: year ? Number(year) : undefined,
    month: iso ? Number(iso) : monthOf(name),
    day: day ? Number(day) : undefined,
    text: match[0],
    start: match.index ?? 0,
  }
}

/** @returns Each date once, and the text with them blanked out */
export const readDates = (text: string) => {
  const dates: DateMention[] = []
  let rest = text
  for (const pattern of PATTERNS) {
    for (const match of rest.matchAll(pattern)) {
      if (!isMonthUse(match, rest)) continue
      dates.push(mentionOf(match))
      const blank = ' '.repeat(match[0].length)
      rest =
        rest.slice(0, match.index) +
        blank +
        rest.slice(match.index + blank.length)
    }
  }
  return { dates, rest }
}

/** A year the fact leaves out must still be a number of the facts. */
export const isKnownDate = (
  { year, month, day }: DateMention,
  known: readonly DateMention[],
  numbers: ReadonlySet<string>
) =>
  known.some(
    (fact) =>
      fact.month === month &&
      (day === undefined || fact.day === day) &&
      (year === undefined ||
        (fact.year === undefined
          ? numbers.has(String(year))
          : fact.year === year))
  )
