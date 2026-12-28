/**
 * The story as the gate judges it: of its dead, those this draft speaks of.
 *
 * @module domains/news/services/composer/dead
 */
import type { NewsDraft } from '@news/types'
import { deadInText } from '@news/utils/deceased'
import type { ReadStory } from './sources'

export const withDeadInText = (
  read: ReadStory,
  { title, standfirst, body }: NewsDraft
): ReadStory => {
  const { built, sources } = read
  // Without the pages nothing tells a role apart: the name holds it.
  if (!sources || !built.deceased?.length) return read
  const text = [
    title,
    standfirst,
    ...body.map((part) => ('text' in part ? part.text : '')),
  ].join('\n')
  const pages = sources.pages.flatMap((page) => page.paragraphs)
  const deceased = deadInText(built.deceased, text, pages)
  return { ...read, built: { ...built, deceased } }
}
