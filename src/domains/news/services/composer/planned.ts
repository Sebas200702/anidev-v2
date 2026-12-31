/**
 * The page line that only plans, or has from somebody, what a sentence tells as
 * done: "would have surgery" is not "had surgery".
 *
 * @module domains/news/services/composer/planned
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { HEDGES } from '@news/utils/source-claims/stands-words'
import { wordsOf } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import { type Place, supportOf } from '@news/utils/support'

export const PLANNED =
  'the page only plans it or has it from somebody: keep "would", "will", "planned" or who says it'

/** @returns The line to follow, or `null` */
export type Planned = (sentence: string) => string | null

export const plannedReader = (
  story: StoryInput,
  places: readonly Place[]
): Planned => {
  const { faultOf } = supportOf(places, story)
  const lines = piecesOf(places.map(({ text }) => text)).filter((line) =>
    HEDGES.some((hedge) => hedge.test(line))
  )
  return (sentence) => {
    if (faultOf(sentence) !== 'hedge') return null
    const said = new Set(wordsOf(sentence))
    const shared = (line: string) =>
      wordsOf(line).filter((word) => said.has(word)).length
    const [best] = [...lines].sort((a, b) => shared(b) - shared(a))
    return best ? best.slice(0, 200) : null
  }
}
