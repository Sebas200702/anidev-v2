/**
 * A first paragraph that never names its work tells the reader nothing.
 *
 * @module domains/news/services/composer/nameless
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { formsOf } from '@news/utils/source-claims/page-work'
import { holdsWork } from '@news/utils/source-claims/work-names'
import type { StoryInput } from '@news/utils/story-input'
import type { Problem } from './problems'

/**
 * @returns The sentence that has to take the name, with why, or `null` when
 *   the paragraph names its work
 */
export const namelessIn = (
  { work, subject, nativeTitle, aliases = [] }: StoryInput,
  paragraph = ''
): [string, Problem] | null => {
  const names = [work, subject, nativeTitle, ...aliases].flatMap((title) =>
    title ? formsOf(title) : []
  )
  const [first] = piecesOf([paragraph])
  if (!work || !first || names.some((name) => holdsWork(paragraph, name))) {
    return null
  }
  return [
    first,
    {
      reasons: [`the article never says which work: name the work, "${work}"`],
      facts: [`The work is ${work}`],
      held: [],
      mayAdd: formsOf(work)[0].split(/\s+/).length + 2,
    },
  ]
}
