/**
 * The word flags of an article read from pages, once more against what it
 * cites, while the page is in memory: what stands there, or is told twice, is
 * no alarm for a person.
 *
 * @module domains/news/services/composer/settle
 */
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import { COMMON } from '@news/utils/source-claims/vocabulary'
import { wordsOf } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import { isOtherStart, isSummed } from './on-page'

/** Plain vocabulary of the trade, and words of time around a date. */
const PLAIN = new Set([
  ...COMMON,
  ...'english shonen shounen shojo seinen tv cd dvd in for on by'.split(' '),
])
const NEWS = /\b(?:join\w*|add(?:s|ed|ing)?|new(?:ly)?|announc\w+)\b/i
const OLD = /\b(?:previously|already|returning|reprising|reprises?)\b/i
const STEMS: [RegExp, RegExp][] = [
  [/\bjoin/i, /\bjoin|\bnew cast\b|\badd/i],
  [/\b(?:debut|premier|air)/i, /\b(?:debut|premier|air|launch)/i],
]

export interface Cited {
  /** Paragraphs of the body, in order, each with what it names. */
  paragraphs: string[]
  /** Every paragraph of the pages: what the head is told from. */
  pages: string[]
  titles: string[]
}

const textsIn = ({ body }: NewsDraft) =>
  body.flatMap((part) => ('text' in part ? [part.text] : []))

type Read = (block: NewsCheckFlag['block']) => { text: string; cited: string }

const readerOf = (draft: NewsDraft, { paragraphs, pages }: Cited): Read => {
  const at = draft.body.flatMap((part, block) =>
    part.type === 'paragraph' ? [block] : []
  )
  return (block) => {
    if (block === 'headline') {
      return { text: draft.title, cited: pages.join('\n') }
    }
    if (block === 'standfirst') {
      return { text: draft.standfirst, cited: pages.join('\n') }
    }
    const part = typeof block === 'number' ? draft.body[block] : undefined
    const found = at.indexOf(block as number)
    return {
      text: part && 'text' in part ? part.text : '',
      cited: paragraphs[found] ?? pages.join('\n'),
    }
  }
}

const isBacked = (
  { kind, text }: NewsCheckFlag,
  said: { text: string; cited: string },
  titles: string[],
  sources: string[],
  pages: string[]
): boolean => {
  const cited = new Set(wordsOf(said.cited))
  const words = wordsOf(text)
  // An outlet named in the text is told by another rule.
  if (sources.includes(text)) return false
  if (kind === 'name') {
    const own = new Set(titles.flatMap(wordsOf))
    // The `s` of a possessive is no part of a name.
    const given = new Set([...cited, ...pages.flatMap(wordsOf)])
    return words.every(
      (w) => w === 's' || given.has(w) || own.has(w) || PLAIN.has(w)
    )
  }
  if (kind === 'date' || kind === 'number') {
    const needed = words.filter((w) => !['in', 'for', 'on', 'by'].includes(w))
    // One paragraph gives it whole, whichever the writer cited.
    return (
      needed.length > 0 &&
      [said.cited, ...pages].some((from) => {
        const there = new Set(wordsOf(from))
        return needed.every((w) => there.has(w))
      })
    )
  }
  if (kind === 'phrase') {
    if (` ${wordsOf(said.cited).join(' ')} `.includes(` ${words.join(' ')} `)) {
      return true
    }
    return STEMS.some(([of, by]) => of.test(text) && by.test(said.cited))
  }
  // Old news matters only where the text tells it as new: a returning cast that
  // is only listed is no mistake.
  if (kind === 'known') {
    const sentence = said.text
      .split(/(?<=[.!?])\s+/)
      .find((s) => s.includes(text))
    const told = sentence ?? ''
    return OLD.test(told) || !NEWS.test(told)
  }
  return false
}

export const settleFlags = (
  draft: NewsDraft,
  cited: Cited,
  { sourceNames }: Pick<StoryInput, 'sourceNames'>
): NewsCheckFlag[] => {
  const read = readerOf(draft, cited)
  const texts = [draft.title, draft.standfirst, ...textsIn(draft)]
  const isOnPage = ({ kind, text }: NewsCheckFlag) =>
    (kind === 'source-conflict' && isOtherStart(text, cited.pages)) ||
    (kind === 'number' && isSummed(text, texts, cited.pages))
  const open = draft.checkFlags.filter(
    (flag) =>
      !isOnPage(flag) &&
      (flag.block === null ||
        !isBacked(
          flag,
          read(flag.block),
          cited.titles,
          sourceNames,
          cited.pages
        ))
  )
  const isKnownThere = (block: NewsCheckFlag['block']) =>
    open.some((f) => f.kind === 'known' && f.block === block)
  const seen = new Set<string>()
  return open.filter(({ kind, text, block }) => {
    if (kind === 'phrase' && /^join/i.test(text) && !isKnownThere(block)) {
      return false
    }
    const key = `${block}|${wordsOf(text).join(' ') || kind}`
    if (seen.has(key)) return false
    seen.add(key)
    if (kind !== 'date' && kind !== 'number') return true
    // A year or a month of a date already flagged.
    const words = wordsOf(text)
    return !open.some(
      (other) =>
        other.block === block &&
        other.kind === 'date' &&
        wordsOf(other.text).length > words.length &&
        words.every((w) => wordsOf(other.text).includes(w))
    )
  })
}
