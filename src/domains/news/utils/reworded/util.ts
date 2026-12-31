/**
 * Whether a reworded sentence still says what the one it replaces said: the
 * same names, numbers, dates, negations and hedges, and about the same length.
 * Pure.
 *
 * @module domains/news/utils/reworded/util
 */
import { without } from '@news/utils/source-claims/strip'

const WORD = /[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{M}\p{N}]+)*/gu
/** Capitals of grammar, not of a name. */
const PLAIN = new Set(
  'a an the it he she they this that these those in on at after before as with for by from of and but also its his her their following meanwhile since during when while however additionally both now'.split(
    ' '
  )
)
const NUMBER = new RegExp(
  [
    String.raw`\d|^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|`,
    String.raw`twelve|first|second|third|fourth|fifth|sixth|seventh|eighth|`,
    String.raw`ninth|tenth)$`,
  ].join(''),
  'i'
)
const NEGATION = /^(?:not|no|never|nor|without|except|only|.*n['’]t)$/i
const HEDGES = [
  /\breportedly|\ballegedly|\baccording to|\brumou?r/i,
  /\b(?:will|set to|scheduled|planned|plans|expected|due|slated)\b/i,
  /\b(?:may|might|could|possibly)\b/,
]

const wordsIn = (text: string) =>
  (text.match(WORD) ?? []).map((word) => word.replace(/['’]s$/, ''))

/** "Hanno is credited for Hiro Hanno's work": a pronoun swapped for a name. */
const FULL_NAME = /\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+)+/gu
const repeatsName = (text: string) => {
  const names = (text.match(FULL_NAME) ?? []).map((name) =>
    name.replace(/['’]s$/, '')
  )
  return new Set(names).size < names.length
}

const isName = (word: string) =>
  /^\p{Lu}/u.test(word) && !PLAIN.has(word.toLowerCase())

const tally = (words: string[], pattern: RegExp) =>
  words
    .filter((word) => pattern.test(word))
    .map((word) => word.toLowerCase())
    .sort((a, b) => a.localeCompare(b))
    .join(' ')

export interface Allowed {
  /** What the sentence may take names and numbers from. */
  facts?: string[]
  /** Who says it, or a plan, may be put back. */
  mayHedge?: boolean
  /** A wrong season is replaced by the one of its facts. */
  mayCorrect?: boolean
  /**
   * What it says is wrong: the fix may lose or turn any of it, but takes names
   * and numbers from its facts alone. Readers judge what it says.
   */
  mayRewrite?: boolean
  /** Words more than the sentence had, for a name it has to take. */
  mayAdd?: number
  /** Names of works: a "no" inside one denies nothing. */
  titles?: readonly string[]
}

export const isFaithful = (
  from: string,
  to: string,
  {
    facts = [],
    mayHedge,
    mayCorrect,
    mayRewrite,
    mayAdd = 0,
    titles = [],
  }: Allowed = {}
): boolean => {
  const [old, next] = [wordsIn(from), wordsIn(to)]
  const [had, has] = [new Set(old), new Set(next)]
  // The first word of a sentence is capital whatever it is.
  const lost = old.slice(1).filter((word) => isName(word) && !has.has(word))
  const given = new Set(facts.flatMap(wordsIn))
  const added = next
    .slice(1)
    .filter((word) => isName(word) && !had.has(word) && !given.has(word))
  const numbers = (words: string[]) => words.filter((w) => NUMBER.test(w))
  const lostNumber =
    !mayCorrect && numbers(old).some((word) => !next.includes(word))
  const newNumber = numbers(next).some(
    (word) => !old.includes(word) && !given.has(word)
  )
  if (repeatsName(to) && !repeatsName(from)) return false
  if (mayRewrite) {
    const isLong = next.length > Math.max(old.length * 2, 30)
    return next.length > 3 && !isLong && !added.length && !newNumber
  }
  const denies = (text: string) =>
    tally(wordsIn(without(text, titles)), NEGATION)
  const [denied, denying] = [denies(from), denies(to)]
  return (
    !lost.length &&
    !added.length &&
    !lostNumber &&
    !newNumber &&
    denied.split(' ').length === denying.split(' ').length &&
    !!denied === !!denying &&
    HEDGES.every((hedge) =>
      mayHedge
        ? !hedge.test(from) || hedge.test(to)
        : hedge.test(from) === hedge.test(to)
    ) &&
    next.length >= old.length * 0.6 &&
    next.length <= old.length * 1.4 + (mayHedge ? 4 : 0) + mayAdd
  )
}
