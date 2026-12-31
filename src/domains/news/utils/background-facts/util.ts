/**
 * The facts a sentence gives of an entry, in the words code can read for sure.
 * Anything said another way is left to the other checks. Pure.
 *
 * @module domains/news/utils/background-facts/util
 */
import type { Fact } from '@news/tools/check-facts/types'

const MONTHS =
  'january february march april may june july august september october november december'.split(
    ' '
  )
const DATE = String.raw`(?:(${MONTHS.join('|')})(?: (\d{1,2})(?:st|nd|rd|th)?,?)? )?((?:19|20)\d\d)`
const NAME = String.raw`((?:\p{Lu}[\p{L}\p{M}'’-]*)(?: \p{Lu}[\p{L}\p{M}'’-]*){0,3})`

const two = (value: string | number) => String(value).padStart(2, '0')

const dayOf = (month?: string, day?: string, year?: string) =>
  [
    year,
    month && two(MONTHS.indexOf(month.toLowerCase()) + 1),
    month && day && two(day),
  ]
    .filter(Boolean)
    .join('-')

const dated = (relation: 'born' | 'died', verb: string, text: string) => {
  const found = new RegExp(
    String.raw`\b${verb}(?: on| in)? ${DATE}\b`,
    'i'
  ).exec(text)
  return found ? [{ relation, value: dayOf(...found.slice(1, 4)) }] : []
}

const NAMED: [Fact['relation'], RegExp][] = [
  ['author', new RegExp(String.raw`\b[Mm]anga (?:written )?by ${NAME}`, 'u')],
  [
    'studio',
    new RegExp(String.raw`\b(?:[Aa]nimated by|at [Ss]tudio) ${NAME}`, 'u'),
  ],
  ['director', new RegExp(String.raw`\b[Dd]irected by ${NAME}`, 'u')],
]

const sourceOf = (text: string): Fact[] => {
  if (/\boriginal (?:anime|work|series)\b/i.test(text)) {
    return [{ relation: 'source', value: 'original' }]
  }
  const [, kind] =
    /\b(?:based on|adapts|adapted from|adaptation of) [^.]{0,60}?\b(manga|novel|game)\b/i.exec(
      text
    ) ?? []
  return kind ? [{ relation: 'source', value: kind.toLowerCase() }] : []
}

export const factsIn = (sentence: string): Fact[] => [
  ...dated('born', 'born', sentence),
  ...dated('died', '(?:died|passed away)', sentence),
  ...sourceOf(sentence),
  ...NAMED.flatMap(([relation, pattern]) => {
    const [, value] = pattern.exec(sentence) ?? []
    return value ? [{ relation, value }] : []
  }),
]
