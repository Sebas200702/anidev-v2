/**
 * Whether a sentence may be believed, from the places its article was written
 * from: code says what is wrong, a second reader what is there.
 *
 * @module domains/news/utils/support/util
 */
import { namesIn } from '@news/utils/source-claims/knowledge'
import {
  isFunction,
  isWhen,
  plain,
} from '@news/utils/source-claims/stands-words'
import { wordsOf } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import { isCounted } from './counted'
import { fullDatesIn, withDays } from './days'
import { faultFinder } from './faults'
import { withYears } from './lines'
import type { Place } from './types'

export const supportOf = (places: readonly Place[], story: StoryInput) => {
  const given = new Map(
    places.map(({ id, text, date }) => {
      const dated = withDays(withYears(text, date), date)
      const words = new Set(wordsOf(dated).map(plain))
      return [id, { words, days: fullDatesIn(dated) }] as const
    })
  )
  return {
    faultOf: faultFinder(places, story),
    isCounted,
    /**
     * Do the places a reader names say anything of the sentence? One that
     * names somebody or something shares more with its place than a word, and
     * a full date is the date of its place.
     */
    isHeldBy: (sentence: string, ids: readonly string[]): boolean => {
      const said = wordsOf(sentence).filter((word) => !isFunction(word))
      const sets = ids.flatMap((id) => given.get(id) ?? [])
      const found = said.filter((word) =>
        sets.some(({ words }) => words.has(plain(word)))
      )
      const days = new Set(sets.flatMap((set) => set.days))
      if (fullDatesIn(sentence).some((day) => !days.has(day))) return false
      const isTelling = namesIn(sentence).length > 0 || said.some(isWhen)
      return found.length > 0 && (!isTelling || found.length * 3 >= said.length)
    },
  }
}
export type Support = ReturnType<typeof supportOf>
