/**
 * Whether a title names the work of its story, by any of its names or the head
 * of one.
 *
 * @module domains/news/services/composer/headline-names
 */
import { titleOf } from '@news/utils/source-claims/about'
import { without } from '@news/utils/source-claims/strip'
import { COMMON } from '@news/utils/source-claims/vocabulary'
import { holds, wordsOf } from '@news/utils/source-claims/words'
import { holdsWork } from '@news/utils/source-claims/work-names'
import type { StoryInput } from '@news/utils/story-input'

/** `Re:ZERO -Starting…` is Re:ZERO; `Spider-Man` is whole. */
const SUBTITLE = /: |\s[-–—]\s?/

/** Words that open many titles and name none by themselves. */
const GENERIC = new Set([
  ...COMMON,
  ...'love girl girls boy world life magic sword school hero king queen black white blue red new the my our'.split(
    ' '
  ),
])

/** A head of one word needs its capital, and to be no everyday one. */
const holdsHead = (title: string, head: string) => {
  const words = wordsOf(head)
  if (words.length > 1) return holds(title, head)
  const [word = ''] = words
  return !GENERIC.has(word) && without(title, [head]) !== title
}

export const namesWork = (
  {
    work,
    subject,
    nativeTitle,
    eventName,
    aliases = [],
    entryTitles = [],
  }: StoryInput,
  title: string
): boolean =>
  !work ||
  [work, subject, nativeTitle, eventName, ...aliases, ...entryTitles].some(
    (name) => {
      if (!name) return false
      const plain = titleOf(name)
      const [head] = plain.split(SUBTITLE)
      return (
        holdsWork(title, name) ||
        holdsWork(title, plain) ||
        (head !== plain && holdsHead(title, head))
      )
    }
  )
