/**
 * Whether a sentence ties a role to one very person, and not to another it
 * names: `Director: X; Script: Y` ties each to its own.
 *
 * @module domains/news/utils/source-claims/tied
 */
import { DOES, HAS_NAME, HAS_ROLE, NAMES, OTHER, signed, WHO } from './signed'
import { wordsOf } from './words'

const BETWEEN = /[;,)]|(?<=\p{L})\. |\b(?:and|while|whereas|but|with)\b/iu
const BACKWARD = /\b(?:as|as the|plays?|playing|voic(?:es|ing)|stars as)$/i
const FORWARD = /^(?:is|was|will be|:|by|played by|voiced by)\b|^:/i

const hasName = (part: string) => HAS_NAME.test(part)
const isList = (part: string) =>
  hasName(part) &&
  !wordsOf(part.replace(NAMES, ' ')).length &&
  !HAS_ROLE.test(part)

/** Where in a clause the name of its role stands, or `-1`. */
const ownerIn = (part: string): number => {
  const at = part.search(HAS_ROLE)
  const [before, after] = [part.slice(0, at), part.slice(at + 1).trimStart()]
  const last = Math.max(before.lastIndexOf(WHO), before.lastIndexOf(OTHER))
  const next = after.search(HAS_NAME)
  const following = next < 0 ? -1 : part.length - after.length + next
  if (after.startsWith(':')) return following
  if (last < 0) return following
  if (following < 0) return last
  if (part[at] === DOES && !/^by\b/i.test(after)) return last
  if (BACKWARD.test(before.trim())) return last
  if (next === 0 || FORWARD.test(after)) return following
  const words = (text: string) => wordsOf(text).length
  return words(before.slice(last)) <= words(after.slice(0, next))
    ? last
    : following
}

export type Tie = 'tied' | 'other' | 'absent'

/** @param works - Titles, which are nobody */
export const tieOf = (
  sentence: string,
  name: string,
  role: string,
  works: string[] = []
): Tie => {
  const text = signed(sentence, name, role, works)
  if (!text || !HAS_ROLE.test(text)) return 'absent'
  const parts = text.split(BETWEEN).filter((part) => part.trim())
  /** The names in a row from here on, one clause each. */
  const row = (from: number, step: 1 | -1) => {
    let found = ''
    for (let at = from; parts[at] && isList(parts[at]); at += step) {
      found += parts[at]
    }
    return found
  }
  /** `X, the director`, `X joins and will direct`; else whoever comes next. */
  const ownerNear = (at: number): string => {
    const before = parts.slice(0, at).findLastIndex(hasName)
    if (before < 0) {
      const next = parts.find((part, to) => to > at && hasName(part))
      return next?.match(NAMES)?.[0] ?? ''
    }
    const last = [...parts[before].matchAll(NAMES)].at(-1)?.[0] ?? ''
    return isList(parts[before]) ? last + row(before, -1) : last
  }
  /** Everybody the role of this clause is given to. */
  const ownersOf = (part: string, at: number): string => {
    if (!hasName(part)) return ownerNear(at)
    const owner = ownerIn(part)
    if (owner > part.search(HAS_ROLE)) return part[owner] + row(at + 1, 1)
    const isFirst = !hasName(part.slice(0, owner))
    return part[owner] + (isFirst ? row(at - 1, -1) : '')
  }
  const isTied = parts.some(
    (part, at) => HAS_ROLE.test(part) && ownersOf(part, at).includes(WHO)
  )
  return isTied ? 'tied' : 'other'
}
