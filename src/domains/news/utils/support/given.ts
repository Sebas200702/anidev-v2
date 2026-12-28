/**
 * Whether one line of the places gives what one clause says: who does it, when
 * it is, and nothing to the contrary.
 *
 * @module domains/news/utils/support/given
 */
import { PEOPLE_WORDS } from '@news/utils/source-claims/ordinary'
import { isAct, plain } from '@news/utils/source-claims/stands-words'
import {
  COMMON,
  EVENT_GROUPS,
  SAID_AS,
} from '@news/utils/source-claims/vocabulary'
import { wordsOf } from '@news/utils/source-claims/words'
import { hedgesIn, isDenied, type Line } from './lines'
import type { Clause, Fault } from './types'

const has = (all: Iterable<string>, wanted: string[]) => {
  const held = new Set(all)
  return wanted.every((word) => held.has(word))
}
const JOIN = plain('join')
/** How a sentence says a credit, which a list gives without a verb. */
const CREDIT_WORDS = new Set(
  'handle act serve work take role alongside'.split(' ').map(plain)
)
const isEmptyWord = (word: string) =>
  PEOPLE_WORDS.has(word) || COMMON.has(word) || CREDIT_WORDS.has(word)

/** @param held - Every word of the places, in its plain form */
export const clauseJudge = (lines: Line[], held: ReadonlySet<string>) => {
  /** Do these lines give it, one of them alone? Else what stands against it. */
  const among = (
    clause: Clause,
    said: string,
    isGiven: (found: Clause, line: Line) => boolean,
    otherwise: Fault
  ): Fault | null => {
    const found = lines.filter((line) =>
      line.clauses.some((other) => isGiven(other, line))
    )
    if (!found.length) return otherwise
    const agreed = found.filter((l) => l.isNegated === isDenied(clause.text))
    if (!agreed.length) return 'denied'
    const own = hedgesIn(said)
    return agreed.some(({ hedges }) => hedges.every((is, at) => !is || own[at]))
      ? null
      : 'hedge'
  }

  const ofPerson = (clause: Clause, said: string) => {
    const { names, dates, content } = clause
    // A list of additional staff says of each name that they join.
    const isListed = SAID_AS.join.some((word) => held.has(word))
    const acts = clause.acts.filter((act) => !(isListed && act === JOIN))
    const told = content.filter(
      (w) =>
        !isEmptyWord(w) && !dates.includes(w) && !(isListed && w === JOIN)
    )
    // "Not" or "no longer", of a person, needs a line that says so.
    const otherwise = isDenied(clause.text) ? 'denied' : 'person'
    if (acts.length && told.some((word) => !held.has(word))) return otherwise
    const isGiven = (found: Clause, line: Line) =>
      has([...found.names, ...found.content], [...names, ...dates]) &&
      has(found.acts, acts) &&
      // An art director is no director.
      (!acts.includes('job0') ||
        found.acts.every(
          (act) => act.startsWith('job') || acts.includes(act)
        )) &&
      (acts.length > 0 || has(line.words, told))
    return among(clause, said, isGiven, otherwise)
  }

  const ofDate = (clause: Clause, said: string) => {
    const { dates, names, content } = clause
    const told = [...names, ...content].filter(
      (word) => !dates.includes(word) && (isAct(word) || !isEmptyWord(word))
    )
    const isGiven = (found: Clause) =>
      has(found.dates, dates) &&
      (!told.length ||
        told.some((w) => found.names.includes(w) || found.content.includes(w)))
    return among(clause, said, isGiven, 'date')
  }

  /** An event told without a date: somewhere, and no other way. */
  const ofEvent = (clause: Clause, said: string) => {
    const groups = EVENT_GROUPS.filter((group) =>
      group.some((word) => wordsOf(clause.text).includes(word))
    ).map((group) =>
      [...group, ...(SAID_AS[group[0]] ?? [])].flatMap((word) => [
        word,
        plain(word),
      ])
    )
    if (!groups.length && !isDenied(clause.text)) return null
    const isGiven = (_: Clause, line: Line) =>
      groups.every((group) => group.some((word) => line.words.has(word))) &&
      clause.content.some((word) => line.words.has(word))
    return among(clause, said, isGiven, 'absent')
  }
  return { ofPerson, ofDate, ofEvent }
}
