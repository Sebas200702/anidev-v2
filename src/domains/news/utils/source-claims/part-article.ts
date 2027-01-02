/**
 * An article on a new cour or part may not give it the channels, streaming,
 * dub, songs, cast or premiere its pages tell only of another. Pure.
 *
 * @module domains/news/utils/source-claims/part-article
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { partsIn } from '@news/utils/news-meaning/parts'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import type { Place } from '@news/utils/support'
import { detailsIn, giverOf } from './episode-details'
import { NEW_CAST, type PartPage, partNews } from './part'
import { holds } from './words'

/** Why such a sentence goes. */
export const OTHER_PART = 'the page tells it of another part'

/** It tells when, where or with whom something runs. */
const OF_RUN =
  /\b(?:air(?:s|ed|ing)?|broadcast\w*|premier\w*|debut\w*|stream\w*|dub\w*|subtitle\w*|cast|star\w*|voice\w*|songs?|themes?|channels?|networks?)\b|-dubbed/i
/** `the cour`, `this July 2027 cour`. */
const OF_IT =
  /\b(?:the|this) (?:(?!first|second|third|fourth)[\p{L}\d]+ ){0,3}(?:cour|part)\b(?! of)/iu
const COMING = /\b(?:will|upcoming)\b/i
/** `... in July 2027 on Tokyo MX and BS11.` */
const ON_CHANNELS = new RegExp(
  [
    String.raw`^(.+?),? (?:on|via|through) (?!(?:January|February|March|April|`,
    String.raw`May|June|July|August|September|October|November|December)\b)`,
    String.raw`\p{Lu}[\p{L}\d-]*(?:(?:, and|,| and)? \p{Lu}[\p{L}\d-]*)*\.$`,
  ].join(''),
  'u'
)

/** The pages again, from places in their order. */
const pagesOf = (places: readonly Place[]): PartPage[] => {
  const pages = new Map<string, { paragraphs: string[]; date?: string }>()
  for (const { id, text, date } of places) {
    const [, page] = /^(S\d+)P/.exec(id) ?? []
    if (!page) continue
    const known = pages.get(page) ?? { paragraphs: [], date }
    known.paragraphs.push(text)
    pages.set(page, known)
  }
  return [...pages.values()]
}

/**
 * @returns Whether a sentence says of the new part what the pages tell only of
 *   another; always `false` unless one is surely announced
 */
export const partReader = (places: readonly Place[]) => {
  const news = partNews(pagesOf(places))
  if (!news) return () => false
  const { number, season } = news.part
  const all = news.told.flat(2)
  const textOf = (isOther: boolean) =>
    all.flatMap((one) => (one.isOther === isOther ? [one.text] : [])).join('\n')
  const [own, others] = [textOf(false), textOf(true)]
  const [givesOwn, givesOther] = [giverOf(own), giverOf(others)]
  const isCastOfOther = NEW_CAST.test(others) && !NEW_CAST.test(own)

  return (sentence: string): boolean => {
    const parts = partsIn(sentence)
    const isOfAnother =
      parts.some((part) => part !== number) ||
      seasonsIn(sentence).some((one) => season && one.season !== season)
    if (isOfAnother) return false
    if (NEW_CAST.test(sentence) && isCastOfOther) return true
    const isOfPart =
      parts.length > 0 || OF_IT.test(sentence) || COMING.test(sentence)
    return (
      isOfPart &&
      OF_RUN.test(sentence) &&
      detailsIn(sentence).some(
        (detail) => givesOther(detail) && !givesOwn(detail)
      )
    )
  }
}

/** The news itself stays when only its channels are another part's. */
export const withoutLent = (
  sentence: string,
  isOfOther: (sentence: string) => boolean
): string => {
  if (!isOfOther(sentence)) return sentence
  const [, told] = ON_CHANNELS.exec(sentence) ?? []
  return told && !isOfOther(`${told}.`) ? `${told}.` : sentence
}

const OF_PART = new Set<QuotedClaim['kind']>([
  'premiere',
  'streaming',
  'streaming_start',
  'cast',
  'opening_song',
  'ending_song',
  'insert_song',
  'theme_song',
])

/** @returns Whether a claim is quoted from what a page tells of another part */
export const claimOfOtherPart = (pages: readonly SourcePage[]) => {
  const news = partNews(pages)
  return ({ kind, source, paragraph, quote }: QuotedClaim): boolean => {
    if (!news || !OF_PART.has(kind)) return false
    const at = pages.findIndex(({ number }) => number === source)
    const told = news.told[at]?.[paragraph - 1] ?? []
    const from = told.filter(({ text }) => holds(text, quote))
    return from.length > 0 && from.every(({ isOther }) => isOther)
  }
}
