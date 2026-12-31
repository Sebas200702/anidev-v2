/**
 * What a sentence gives that may belong to one episode and not to another:
 * names, numbers, days and the words of a credit or a broadcast. Pure.
 *
 * @module domains/news/utils/source-claims/episode-details
 */
import { PEOPLE_WORDS } from './ordinary'
import { COMMON } from './vocabulary'
import { wordsOf } from './words'

const NAME =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+|\p{Lu}[\p{L}\p{M}\d]*/gu
const NUMBER = /\d+/g
const CALENDAR = new Set(
  `january february march april may june july august september october november
  december monday tuesday wednesday thursday friday saturday sunday`.split(
    /\s+/
  )
)

/** Words any of which tells it. */
export type Detail = readonly string[]

/** One thing told each, however it is worded. */
const TOLD: Detail[] = [
  'air airs aired airing broadcast broadcasts broadcasting',
  'premiere premieres premiered premiering debut debuts debuted debuting',
  'stream streams streamed streaming',
  'star stars starred starring voice voices voiced voicing',
  'direct directs directed directing director directors',
  'write writes wrote written writing writer writers script scripts',
  'compose composes composed composing composer composers',
  'design designs designed designing designer designers',
  'animate animates animated animating animation animator studio',
  `perform performs performed performing performer sing sings sang sung
  singer song songs theme`,
].map((words) => words.split(/\s+/))

/** Ways to say that something was shown. */
export const BROADCASTS = TOLD.slice(0, 3)
export const isBroadcast = (detail: Detail) => BROADCASTS.includes(detail)
/** Of what was told, not of whom or when. */
export const isTold = (detail: Detail) => TOLD.includes(detail)

/** A teaser put online is no place to watch the episode. */
const VIDEO =
  /\bstream\w*(?=[^.]*\b(?:trailer|teaser|video|promo|commercial)\b)/gi
const withoutVideo = (text: string) => text.replace(VIDEO, '')

const isPlain = (word: string) =>
  !CALENDAR.has(word) &&
  (COMMON.has(word) || PEOPLE_WORDS.has(word) || word === 'franchise')

export const detailsIn = (sentence: string): Detail[] => {
  const text = withoutVideo(sentence)
  const words = new Set(wordsOf(text))
  const names = (text.match(NAME) ?? []).flatMap(wordsOf)
  return [
    ...names.filter((word) => !isPlain(word)).map((word) => [word]),
    ...(text.match(NUMBER) ?? []).map((number) => [number]),
    ...TOLD.filter((group) => group.some((word) => words.has(word))),
  ]
}

/** @returns Whether a text gives a detail */
export const giverOf = (text: string) => {
  const plain = withoutVideo(text)
  const words = new Set([...wordsOf(plain), ...(plain.match(NUMBER) ?? [])])
  return (detail: Detail) => detail.some((word) => words.has(word))
}
