/**
 * A sentence with a sign for one person, for whoever else it names and for a
 * role, to see which of them stand together.
 *
 * @module domains/news/utils/source-claims/signed
 */
import { runsIn } from './names'
import { PEOPLE_WORDS } from './ordinary'
import { ROLES } from './roles'
import { without } from './strip'
import { COMMON } from './vocabulary'
import { holds, wordsOf } from './words'

/** Signs no page holds: the person, others, the role, the role as a verb. */
export const [WHO, OTHER, ROLE, DOES] = ['\uE001', '\uE003', '\uE002', '\uE004']
export const NAMES = /[\uE001\uE003]/g
export const HAS_NAME = /[\uE001\uE003]/
export const HAS_ROLE = /[\uE002\uE004]/
/** What a name follows when it is a title or a place. */
const OF_WORK =
  /\b(?:of|in|for|joins?|to|series|anime|on|from|film|manga|studio)\s+["“]?$/i
const VERB =
  /^(?:direct|helm|writ|compos|design|illustrat|sing|perform|produc|animat)(?:e?s|ed|ing)$|^(?:wrote|sang)$/i

const mark = (text: string, name: string, sign: string) =>
  without(text, [name], { sign, isAnyCase: true })

/** @returns `null` when it speaks of no such role */
export const signed = (
  sentence: string,
  name: string,
  role: string,
  works: string[]
) => {
  let text = mark(without(sentence, works, { sign: ' ' }), name, WHO)
  if (holds(sentence, role)) text = mark(text, role, ROLE)
  else {
    const [says] = ROLES.find(([found]) => isOnly(role, found)) ?? []
    if (!says) return null
    text = text.replace(new RegExp(says.source, `${says.flags}g`), (word) =>
      VERB.test(word) ? DOES : ROLE
    )
  }
  const isPlain = (word: string) => COMMON.has(word) || PEOPLE_WORDS.has(word)
  return text.replace(
    /\p{Lu}[\p{L}\p{M}\d'’-]*(?: \p{Lu}[\p{L}\p{M}\d'’-]*)*/gu,
    (run, at: number) =>
      !runsIn(run, isPlain).length || OF_WORK.test(text.slice(0, at))
        ? run.toLowerCase()
        : OTHER
  )
}

/** The role is the job itself: "Director", "Series Composition". */
const isOnly = (role: string, says: RegExp) =>
  says.test(role) &&
  !wordsOf(role.replace(new RegExp(says.source, `${says.flags}g`), ' ')).some(
    (word) => word !== 'series'
  )
