/**
 * A sentence in clauses, each with the people it tells of.
 *
 * @module domains/news/utils/source-claims/clauses
 */
import { without } from './strip'
import { wordsOf } from './words'

export const CLAUSE =
  /[,;:—–()"“”]|\b(?:and|while|with|but|alongside|as well as|together)\b/i

export interface Clause {
  /** Without the names. */
  clause: string
  who: string[]
}

/** A list of names shares the verb beside it. */
export const clausesOf = (text: string, names: string[]): Clause[] => {
  const out: Clause[] = []
  /** Names in a row with no word of their own yet. */
  let list: string[] = []
  /** Whom a clause without a name tells of. */
  let before = names.slice(0, 1)
  for (const part of text.split(CLAUSE)) {
    const clause = without(part, names).replaceAll('|', ' ')
    const who = names.filter((name) => without(part, [name]) !== part)
    if (!wordsOf(clause).length) {
      list.push(...who)
      continue
    }
    // `A, B and C direct` against `Directed by A, B and C`.
    const isStart = /^\s*\|/.test(without(part.trim(), names))
    const isShared = isStart || (out.length === 0 && who.length === 0)
    if (!isShared) out.at(-1)?.who.push(...list)
    const own = isShared ? [...list, ...who] : who
    out.push({ clause, who: own.length > 0 ? own : [...before] })
    list = []
    if (who.length > 0) before = who
  }
  out.at(-1)?.who.push(...list)
  return out
}
