/**
 * What the automatic run does with a draft whose sources moved on: once per
 * change, and never over a person's work.
 *
 * @module domains/news/services/composer/changed
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { deceasedDoubts } from '@news/utils/news-doubts'
import { isSameFacts } from '@news/utils/facts-mark'
import { mergeFacts } from '@news/utils/story-input'
import { isUntouched } from './blocker'
import { markOf } from './mark'
import type { ComposeResult } from './types'

/** Is the stored text told from other facts than today's? */
export const isOutdated = (story: StoryRecord): boolean => {
  const { isStale, mark } = story.article ?? {}
  return !!isStale || (!!mark && !isSameFacts(markOf(story).kind, mark.kind))
}

/** Whoever the sources call dead, as the doubt an editor reads. */
export const deceasedIn = ({ signals }: StoryRecord) =>
  deceasedDoubts(mergeFacts(signals).deceased)

/** @returns Whether the draft is to be written again. */
export const hasNewFacts = async (story: StoryRecord): Promise<boolean> => {
  const { article } = story
  if (article?.status !== 'draft' || !article.mark) return false
  // Left outdated under today's mark by a run that could not write it.
  if (article.isStale && isUntouched(article)) return true
  if (article.mark.detail === story.facts) return false
  const mark = markOf(story)
  if (mark.kind !== article.mark.kind && isUntouched(article)) return true
  // A new way of writing is no change of the facts: nobody is warned.
  const isSame = isSameFacts(mark.kind, article.mark.kind)
  await newsDraftRepository.markFacts(
    article.id,
    mark,
    !isSame,
    deceasedIn(story)
  )
  return false
}

const UNWRITTEN = new Set(['no-model', 'too-few-facts', 'no-facts'])

/** Notes what a call that wrote nothing leaves on the draft. */
export const noteUnwritten = async (
  story: StoryRecord,
  result: ComposeResult,
  { isAutomatic, isDue }: { isAutomatic: boolean; isDue: boolean }
): Promise<void> => {
  const { article } = story
  if (!article || result.status === 'stored') return
  if (!UNWRITTEN.has(result.reason)) return
  if (!isAutomatic) await newsDraftRepository.markAsked(article.id)
  else if (isDue) {
    const isWarned = !article.isPlaceholder && isOutdated(story)
    await newsDraftRepository.markFacts(
      article.id,
      markOf(story),
      isWarned,
      deceasedIn(story)
    )
  }
}
