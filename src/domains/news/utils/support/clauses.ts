/**
 * A sentence clause by clause: the names, acts and dates that belong together.
 * A page and a draft are read the same way, so both are cut alike.
 *
 * @module domains/news/utils/support/clauses
 */
import { namesIn } from '@news/utils/source-claims/knowledge'
import { ROLES } from '@news/utils/source-claims/roles'
import {
  isFunction,
  isWhen,
  plain,
} from '@news/utils/source-claims/stands-words'
import { wordsOf } from '@news/utils/source-claims/words'
import type { Clause } from './types'

const MONTH =
  'January|February|March|April|May|June|July|August|September|October|November|December'
const BREAKS = new RegExp(
  String.raw`[,;:()]|\b(?:and|while|whereas|but|with|as well as|who|whose|which)\b|\bto (?=\d|(?:${MONTH})\b)`
)
/** `April 12, 2013` is one date. */
const DAY = new RegExp(String.raw`\b((?:${MONTH}) \d{1,2}), (?=\d{4}\b)`, 'g')
/** `Emi Oka as Vera`: a part played. */
const PLAYED = /\b(?:as|plays) (?:the )?(?=["“']?\p{Lu})/gu
/** Not the composition of a series, which is its writing. */
const MUSIC = /\bmusic(?:al)? composition\b/gi
/** `Music: Gus Hay`: one credit, whatever its colon. */
const CREDIT = /^[^:.!?]{2,60}: [^.!?]+$/

/** What tells one director from another. */
const QUALIFIERS = new Set([
  'art',
  'sound',
  'color',
  'photography',
  'assistant',
])
const ACTS = new Set(
  'join return opening end insert new'.split(' ').map((word) => plain(word))
)
/** The families of cast and staff say only that somebody has a part. */
const [CAST, STAFF] = [ROLES.length - 2, ROLES.length - 1]

/** The jobs a text tells, as families of words. */
export const jobsIn = (text: string, side: 0 | 1 = 0) =>
  ROLES.flatMap((role, at) =>
    at !== CAST && at !== STAFF && role[side].test(text) ? [`job${at}`] : []
  )

const NEWISH = /\b(?:more|additional|newly)\b/i

const clauseOf = (text: string, side: 0 | 1, names: string[]): Clause => {
  const words = wordsOf(text).filter((word) => !isFunction(word))
  const said = words.map(plain)
  return {
    text,
    names,
    acts: [
      ...jobsIn(text, side),
      ...said.filter((word) => ACTS.has(word) || QUALIFIERS.has(word)),
      ...(side && NEWISH.test(text) ? ['new'] : []),
    ],
    dates: words.filter(isWhen).map(plain),
    content: said.filter((word) => !names.includes(word)),
  }
}

const carry = (
  own: Clause,
  last: Clause,
  isBare: boolean,
  isNamed: boolean
) => {
  if (isBare) own.acts = last.acts
  if (!isNamed && own.acts.length && !own.dates.length) {
    own.names = last.names
    own.isCarried = true
  }
}

/**
 * A clause without a name goes on about whoever came last; one that is only a
 * name shares what the clause before says.
 *
 * @param side - 0 for what a sentence says, 1 for what a page gives
 */
export const clausesOf = (
  sentence: string,
  side: 0 | 1,
  /** Words that only look like names. */
  isPlain: (word: string) => boolean = () => false
): Clause[] => {
  const text = sentence
    .replace(DAY, '$1 ')
    .replace(PLAYED, 'voices ')
    .replace(MUSIC, 'music')
  const cut = CREDIT.test(text) ? text.split(/,|\band\b/) : text.split(BREAKS)
  const found: Clause[] = []
  let waiting: string[] = []
  for (const part of cut) {
    const names = namesIn(part)
      .map(plain)
      .filter((word) => !isPlain(word))
    const own = clauseOf(part, side, names)
    if (!own.content.length && !names.length) continue
    const last = found.at(-1)
    const isBare = !own.acts.length && !own.dates.length && !own.content.length
    if (isBare && !last) {
      waiting.push(...names)
      continue
    }
    if (last) carry(own, last, isBare, names.length > 0)
    if (waiting.length) own.names = [...waiting, ...own.names]
    waiting = []
    found.push(own)
  }
  if (waiting.length) found.push(clauseOf('', side, waiting))
  return found
}
