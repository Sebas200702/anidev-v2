/**
 * Whether a sentence holds a name, number, date or event of no place at all.
 *
 * @module domains/news/utils/support/absent
 */
import { isWhen, plain } from '@news/utils/source-claims/stands-words'
import { EVENT_GROUPS, SAID_AS } from '@news/utils/source-claims/vocabulary'
import { wordsOf } from '@news/utils/source-claims/words'
import { isCounted, numberOf } from './counted'

/** @param held - Every word of the places, in its plain form */
export const isAbsent = (
  said: string,
  names: string[],
  held: ReadonlySet<string>
): boolean => {
  const words = wordsOf(said)
  /** `five` is there as a word, a digit, or five people listed. */
  const isUncounted = (word: string) =>
    numberOf(word) > 0 &&
    !held.has(word) &&
    !held.has(String(numberOf(word))) &&
    !isCounted(word, [said])
  return (
    names.some((name) => !held.has(name)) ||
    words.some((word) => isWhen(word) && !held.has(plain(word))) ||
    words.some(isUncounted) ||
    EVENT_GROUPS.some(
      (group) =>
        group.some((word) => words.includes(word)) &&
        ![...group, ...(SAID_AS[group[0]] ?? [])].some(
          (word) => held.has(word) || held.has(plain(word))
        )
    )
  )
}
