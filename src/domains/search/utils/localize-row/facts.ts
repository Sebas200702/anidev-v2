/**
 * Translates the values of the preview facts when they are drawn.
 *
 * @module domains/search/utils/localize-row/facts
 */
import { translateLabel, type Words } from './words'

const MONTH = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g
const FULL_DATE = /\b([A-Z][a-z]{2}) (\d{1,2}), (\d{4})/

const localizeDate = (words: Words, value: string): string =>
  value
    .replace(FULL_DATE, (_, month: string, day: string, year: string) =>
      words.text('{month} {day}, {year}', { month, day, year })
    )
    .replace(MONTH, (month) => words.text(month))
    .replace(/\b(\d+) y\/o$/, (_, age: string) =>
      words.text('{age} y/o', { age })
    )
    .replace('(date TBA)', words.text('(date TBA)'))
    .replace('(day TBA)', words.text('(day TBA)'))

const localizeEach = (words: Words, value: string): string =>
  value
    .split(' · ')
    .map((part) => translateLabel(words, part))
    .join(' · ')

const VALUES: Record<string, (words: Words, value: string) => string> = {
  Aired: localizeDate,
  Published: localizeDate,
  Birthday: localizeDate,
  Established: localizeDate,
  Format: localizeEach,
  Role: localizeEach,
  Type: localizeEach,
  Season: (words, value) => {
    const [season, ...year] = value.split(' ')
    return [words.value(season), ...year].join(' ')
  },
  Language: (words, value) => {
    const extra = / \+\d+$/.exec(value)?.[0] ?? ''
    return (
      localizeEach(words, value.slice(0, value.length - extra.length)) + extra
    )
  },
  Dubs: (words, value) =>
    words.text('{count} languages', { count: value.split(' ')[0] }),
  Titles: (words, value) => {
    const studio = /^(\d+) as studio$/.exec(value)
    return studio
      ? words.text('{count} as studio', { count: studio[1] })
      : value
  },
  Length: (words, value) =>
    value
      .replace(/\b(\d+) vol\b/, (_, count: string) =>
        words.text('{count} vol', { count })
      )
      .replace(/\b(\d+) ch\b/, (_, count: string) =>
        words.text('{count} ch', { count })
      ),
}

/** `[label, value]` of a preview fact in the page language. */
export const localizeFact = (
  words: Words,
  [label, value]: [string, string]
): [string, string] => [
  words.text(label),
  words.number(VALUES[label]?.(words, value) ?? value),
]
