/**
 * A page that announces one cour or part of a season also tells how the rest of
 * it ran: which of its sentences are of that. Pure.
 *
 * @module domains/news/utils/source-claims/part
 */
import { NEW_CAST as CLAIMS_CAST } from '@news/utils/fact-slips/new-cast'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { piecesOf } from '@news/utils/prune-draft/pieces'

const NUMBERS: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
}
const PART =
  /\b(?:(?:cours?|part) (\d)|(first|second|third|fourth|[1-4](?:st|nd|rd|th)) (?:cours?|part|half))\b/gi
/** It tells of what comes. */
const COMING = /\b(?:will|upcoming|slated|set to|to (?:air|debut|premiere))\b/i
const NEWS =
  /\b(?:airs?|premieres?|debuts?|returns?|announced|reveals?|unveils?|confirmed|gets?|slated|set|to|will)\b/i
const RAN =
  /\b(?:aired|debuted|premiered|streamed|broadcasted|began (?:air|stream)ing|(?:is|are) (?:(?:also|now|currently) )?streaming)\b/i
/** New cast, or who joins it. */
export const NEW_CAST = new RegExp(
  String.raw`${CLAIMS_CAST.source}|\bcast additions?\b|\bjoins? the cast\b`,
  'i'
)
const CAST_LINE = /^[^.:]{3,60} (?:as|plays) [^.:]{2,60}$/
const YEAR = /\b(?:19|20)\d\d\b/g

/** @returns The numbers of the cours or parts a text names */
export const partsIn = (text: string): number[] => [
  ...new Set(
    [...text.matchAll(PART)].map(
      ([, number, word = '']) =>
        NUMBERS[word.toLowerCase()] ?? Number.parseInt(number ?? word, 10)
    )
  ),
]

export interface PartPage {
  paragraphs: readonly string[]
  date?: string
}

export interface AnnouncedPart {
  number: number
  /** Of its season, when the headline or the opening gives it. */
  season: string | null
}

/** Each sentence, and whether it tells how something else ran. */
export type ToldOf = { text: string; isOther: boolean }[][]

const onlyOne = <Value>(values: readonly Value[]) =>
  new Set(values).size === 1 ? values[0] : null

/** Of one page: its headline, borne by the opening, or the opening alone. */
const openingPart = ({
  paragraphs: [headline = '', lead = ''],
}: PartPage): AnnouncedPart | null => {
  const named = partsIn(headline)
  const [first = ''] = piecesOf([lead])
  const number =
    named.length === 0 && COMING.test(first)
      ? onlyOne(partsIn(first))
      : onlyOne(named)
  const isBorne = named.length === 0 || NEWS.test(headline)
  if (!number || number < 2 || !isBorne) return null
  if (!partsIn(lead).includes(number)) return null
  const seasons = [headline, first]
    .map((text) => onlyOne(seasonsIn(text).map(({ season }) => season)))
    .filter((season) => season !== null)
  return { number, season: seasons[0] ?? null }
}

const isPastYear = (text: string, date?: string) => {
  const now = new Date(date ?? '').getUTCFullYear()
  return (text.match(YEAR) ?? []).some((year) => Number(year) < now - 1)
}

/** Sentence by sentence; one that only goes on is of the one before it. */
const readPage = (
  { paragraphs, date }: PartPage,
  { number, season }: AnnouncedPart
) => {
  /** The announced part is out already: nothing is sure. */
  let hasRun = false
  let isCastList = false
  const told = paragraphs.map((paragraph, at) => {
    const isOfOtherSeason = seasonsIn(paragraph).some(
      (one) => season !== null && one.season !== season
    )
    if (isCastList && CAST_LINE.test(paragraph)) {
      return [{ text: paragraph, isOther: true }]
    }
    isCastList = false
    let isOther = false
    return piecesOf([paragraph]).map((text) => {
      const parts = partsIn(text)
      if (at === 0 || COMING.test(text)) isOther = false
      else if (RAN.test(text)) {
        const isOwn =
          parts.includes(number) && !isOfOtherSeason && !isPastYear(text, date)
        hasRun ||= isOwn && parts.length === 1
        isOther = !isOwn
      } else if (NEW_CAST.test(text) && !parts.includes(number)) {
        isCastList = true
        isOther = true
      } else if (parts.length) {
        // Its plot goes on in the next ones, which may lead to the new part.
        isOther = false
        return { text, isOther: !parts.includes(number) }
      }
      return { text, isOther }
    })
  })
  return { told, hasRun }
}

/**
 * @returns The one cour or part surely announced and what each page tells of
 *   others, or `null`: in doubt nothing is told apart
 */
export const partNews = (
  pages: readonly PartPage[]
): { part: AnnouncedPart; told: ToldOf[] } | null => {
  const found = pages.flatMap((page) => openingPart(page) ?? [])
  const number = onlyOne(found.map((one) => one.number))
  if (!number) return null
  const seasons = found.flatMap(({ season }) => season ?? [])
  if (new Set(seasons).size > 1) return null
  const part = { number, season: seasons[0] ?? null }
  const read = pages.map((page) => readPage(page, part))
  const told = read.map((one) => one.told)
  // A cast of a season that did not run yet is that of its new part too.
  const hasOthers = told
    .flat(2)
    .some(
      ({ text, isOther }) => isOther && !NEW_CAST.test(text) && RAN.test(text)
    )
  return hasOthers && !read.some(({ hasRun }) => hasRun) ? { part, told } : null
}
