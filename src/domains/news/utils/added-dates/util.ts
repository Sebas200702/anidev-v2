/**
 * Dates a fix gives that neither the sentence it replaces nor the paragraph of
 * the page nearest to it holds: a date of another fact is an invention. Pure.
 *
 * @module domains/news/utils/added-dates/util
 */
import { wordsOf } from '@news/utils/source-claims/words'

const MONTH = String.raw`(?:January|February|April|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Aug\.?|Sept?\.?|Oct\.?|Nov\.?|Dec\.?)`
/** Verbs too: months only beside a number or after a word of time. */
const VERB = '(?:March|May)'
const DAY = String.raw`(\d{1,2})(?:st|nd|rd|th)?`
const DATES = [
  new RegExp(
    String.raw`\b(${MONTH}|${VERB}) ${DAY}(?:(?:, ?| )((?:19|20)\d\d))?(?!\d)`,
    'g'
  ),
  new RegExp(
    String.raw`\b${DAY} (${MONTH}|${VERB})(?: ((?:19|20)\d\d))?\b`,
    'g'
  ),
  new RegExp(
    String.raw`\b(${MONTH}|${VERB}|[Ss]pring|[Ss]ummer|[Ff]all|[Aa]utumn|[Ww]inter)(?: of)? ((?:19|20)\d\d)\b`,
    'g'
  ),
  /\b((?:19|20)\d\d)\b/g,
  /\b((?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)s?\b/g,
  new RegExp(
    String.raw`\b(${MONTH})(?![\p{L}\d])|\b(?:in|since|by|until|from|of|this|next|last) (${VERB})\b`,
    'gu'
  ),
]

const part = (text: string) => {
  const word = text.toLowerCase().replace('.', '')
  if (word === 'autumn') return 'fall'
  return /^[a-z]/.test(word) &&
    !/day$|^(?:spring|summer|fall|winter)/.test(word)
    ? word.slice(0, 3)
    : word
}

/** `July 11, 2027`: `jul`, `11`, `2027`; a longer date hides its parts. */
export const datesIn = (text: string): string[][] => {
  let left = text
  return DATES.flatMap((date) => {
    const found = [...left.matchAll(date)].map((match) =>
      match.slice(1).filter(Boolean).map(part)
    )
    left = left.replace(date, (all) => ' '.repeat(all.length))
    return found
  })
}

/** @returns The paragraph that shares most words with the sentence */
export const nearestTo = (sentence: string, paragraphs: readonly string[]) => {
  const said = new Set(wordsOf(sentence))
  const shared = (text: string) =>
    new Set(wordsOf(text).filter((word) => said.has(word))).size
  return [...paragraphs].sort((a, b) => shared(b) - shared(a))[0] ?? ''
}

/** @param paragraphs - Of the pages, their bare days with a year */
export const addsDate = (
  from: string,
  to: string,
  paragraphs: readonly string[]
): boolean => {
  const given = [from, nearestTo(from, paragraphs)].flatMap(datesIn)
  return datesIn(to).some(
    (date) => !given.some((other) => date.every((one) => other.includes(one)))
  )
}
