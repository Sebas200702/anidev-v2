/**
 * A sentence clause by clause: what each asserts, and what has to stand beside
 * what.
 *
 * @module domains/news/utils/source-claims/stands-parts
 */
import {
  HEDGES,
  isAct,
  isEmptyWord,
  isFunction,
  isWhen,
  plain,
} from './stands-words'
import { wordsOf } from './words'

const BREAKS = /[,;:()]|\b(?:and|while|whereas|but|with|as well as)\b/i

/** Words with any capital one that is no function word: a name. */
export const namesOf = (text: string) =>
  (text.match(/\p{Lu}[\p{L}\p{M}\d'’-]*/gu) ?? [])
    .flatMap(wordsOf)
    .filter((w) => !isFunction(w) && !isAct(w) && !isWhen(w))

export const asserted = (text: string) =>
  wordsOf(text)
    .filter((word) => !isEmptyWord(word))
    .map(plain)

export interface Part {
  words: Set<string>
  anchors: string[]
  names: string[]
  /** Its names are those of the clause before. */
  isCarried?: boolean
}

/** An act with no name and no date of its own goes on the last part. */
const addPart = (
  parts: Part[],
  words: string[],
  rest: string[],
  own: string[],
  waiting: string[]
) => {
  const last = parts.at(-1)
  const anchors = [...rest.map(plain), ...own]
  if (!own.length && last && !rest.some(isWhen)) {
    for (const word of words) last.words.add(word)
    last.anchors.push(...anchors)
    return
  }
  // A date of its own stands apart, with whoever it was last said of.
  const carried = own.length ? [] : (last?.names ?? [])
  parts.push({
    words: new Set([...waiting, ...words, ...carried]),
    anchors: [...anchors, ...carried],
    names: own.length ? own : carried,
    isCarried: !own.length,
  })
}

/** Names alone go on to what they do; an act alone belongs to the last names. */
export const partsOf = (text: string): Part[] => {
  const parts: Part[] = []
  let waiting: string[] = []
  let named: string[] = []
  for (const clause of text.split(BREAKS)) {
    const names = namesOf(clause).map(plain)
    const rest = wordsOf(clause).filter(
      (w) => !isFunction(w) && (isAct(w) || isWhen(w))
    )
    const words = asserted(clause)
    if (!words.length) continue
    if (!rest.length) {
      waiting.push(...words)
      named.push(...names)
      continue
    }
    addPart(parts, words, rest, [...named, ...names], waiting)
    waiting = []
    named = []
  }
  if (waiting.length) {
    parts.push({
      words: new Set(waiting),
      anchors: named,
      names: named,
    })
  }
  return parts
}

export const hedgesOf = (text: string) =>
  HEDGES.map((hedge) => (hedge.test(text) ? '1' : '0')).join('')
