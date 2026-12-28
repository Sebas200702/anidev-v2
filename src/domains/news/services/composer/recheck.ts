/**
 * Judges one held draft again, by the rules of a new one. No model writes: the
 * second reader compares the stored text with today's pages.
 *
 * @module domains/news/services/composer/recheck
 */
import { composeLock } from '@news/cache/compose-lock'
import { recheckAttempts } from '@news/cache/recheck'
import {
  type Evidence,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import type { Doubt } from '@news/utils/news-doubts'
import { markOf } from './mark'
import { judgeHeld } from './held-judge'
import { outcomeOf } from './outcome'

export type Rechecked =
  /** `left`: not due, or not to be asked. `spent`: no quota; no attempt. */
  'left' | 'published' | 'held' | 'spent'

const locked = async (storyId: number, id: number): Promise<Rechecked> => {
  const [due] = await newsDraftRepository.dueDrafts(storyId)
  const story = await newsDraftRepository.readStory(storyId)
  if (!due || due.id !== id || story?.facts !== due.facts) return 'left'
  // A source or a link changed since it was written: a person looks.
  if (story.shown !== due.shown) return 'left'
  const before = await recheckAttempts.due(id, due.facts, due.createdMs)
  if (!before) return 'left'
  const used = await newsDraftRepository.publishedToday()
  // Noted first: a run that breaks never asks in a loop.
  if (!(await recheckAttempts.note(id, due.facts, before))) return 'left'
  const judged = await judgeHeld(story, due, used)
  // No answer spends no attempt.
  if (!judged || judged.isUnanswered) {
    const hours = judged?.isOutOfQuota ? 1 : 6
    await recheckAttempts.postpone(id, due.facts, before, hours)
  }
  if (!judged) return 'held'
  if (judged.isOutOfQuota) return 'spent'
  let isLimit = false
  const decide = (seen: Evidence) => {
    const doubts = judged.decide(seen)
    isLimit = doubts.length === 1 && doubts[0].code === 'daily-limit'
    return doubts
  }
  const options = {
    canPublish: true,
    shown: due.shown,
    mark: markOf(story),
    // Read whole and not published: nobody else will look at it.
    isFinal: (doubts: Doubt[]) => outcomeOf(doubts) !== 'unread',
  }
  const saved = await newsDraftRepository.settleDue(
    storyId,
    due,
    decide,
    options
  )
  if (saved && isLimit) await recheckAttempts.restore(id, due.facts, before)
  if (saved?.isPublished) {
    await newsPublicChange({ id: saved.id, slug: saved.slug })
    return 'published'
  }
  return 'held'
}

/** The story is read under the lock its writers take. */
export const recheckDraft = async (
  storyId: number,
  articleId: number
): Promise<Rechecked> => {
  const token = await composeLock.take(storyId)
  if (!token) return 'left'
  try {
    return await locked(storyId, articleId)
  } finally {
    await composeLock.release(storyId, token)
  }
}
