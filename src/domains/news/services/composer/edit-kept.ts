/**
 * Which of the editor's answers take the place of their sentences.
 *
 * @module domains/news/services/composer/edit-kept
 */
import { addsDate } from '@news/utils/added-dates'
import { slipIn } from '@news/utils/fact-slips'
import { plainHeadline } from '@news/utils/headline-copied'
import { isFaithful } from '@news/utils/reworded'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { StoryInput } from '@news/utils/story-input'
import { addsHeadlineProblem } from './headline'
import { namelessIn } from './nameless'
import { namesOf } from './names'
import type { Problem, problemFinder } from './problems'

interface Asked {
  story: StoryInput
  dated: string[]
  find: ReturnType<typeof problemFinder>
  headline: string
  /** The sentence that named nobody. */
  unnamed?: string
}

export const keptFixes = (
  found: [string, Problem][],
  sentences: readonly string[],
  { story, dated, find, headline, unnamed }: Asked
) => {
  const fixed = new Map<string, string>()
  // Out of step, nothing tells which answers which.
  if (sentences.length !== found.length) return fixed
  for (const [index, [from, problem]] of found.entries()) {
    const isTitle = from === headline
    const to = isTitle
      ? plainHeadline(sentences[index], namesOf(story))
      : sentences[index]
    const isKept =
      !!to &&
      isFaithful(from, to, { ...problem, titles: titlesOf(story) }) &&
      !addsDate([from, ...problem.held].join(' '), to, dated) &&
      !find(to, [], isTitle) &&
      !slipIn(to, dated) &&
      !(isTitle && addsHeadlineProblem(story, from, to)) &&
      (from !== unnamed || !namelessIn(story, to))
    if (isKept) fixed.set(from, to)
  }
  return fixed
}
