/**
 * Reads one stored draft that nobody had read, or the text a person changed.
 * No model writes: two readers compare it as it is with today's pages.
 *
 * @module domains/news/services/composer/recheck
 */
import { composeLock } from '@news/cache/compose-lock'
import { type Attempts, recheckAttempts } from '@news/cache/recheck'
import {
  type DueDraft,
  type Evidence,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import { mayPublish } from './auto'
import { checkStoredText } from './check-stored'
import { judgeHeld } from './held-judge'

export type Rechecked =
  /** `left`: not due, or not to be asked. `spent`: no quota; no attempt. */
  'left' | 'published' | 'held' | 'spent'

const isOfAPerson = ({ writer, doubts }: DueDraft) =>
  writer === 'person' || doubts.some(({ kind }) => kind === 'unchecked')

const markOnly = async (
  due: DueDraft,
  before: Attempts
): Promise<Rechecked> => {
  const { draft, ...row } = due
  const outcome = await checkStoredText({
    ...row,
    ...draft,
    modelName: draft.modelName ?? null,
  })
  if (outcome === 'no-answer' || outcome === 'out-of-quota') {
    const hours = outcome === 'no-answer' ? 6 : 1
    await recheckAttempts.postpone(due.id, due.facts, before, hours)
    return outcome === 'no-answer' ? 'held' : 'spent'
  }
  return 'held'
}

const locked = async (storyId: number, id: number): Promise<Rechecked> => {
  const [due] = await newsDraftRepository.dueDrafts(storyId)
  const story = await newsDraftRepository.readStory(storyId)
  if (!story || due?.id !== id) return 'left'
  const before = await recheckAttempts.due(id, due.facts, due.createdMs)
  if (!before) return 'left'
  // Noted first: a run that breaks never asks in a loop.
  if (!(await recheckAttempts.note(id, due.facts, before))) return 'left'
  // Text a person changed only gets marks.
  if (isOfAPerson(due)) return markOnly(due, before)
  const { decide: judge, ...judged } = await judgeHeld(story, due)
  // No answer spends no attempt, and changes nothing on the row.
  if (!judge) {
    const hours = judged.isOutOfQuota ? 1 : 6
    await recheckAttempts.postpone(id, due.facts, before, hours)
    return judged.isOutOfQuota ? 'spent' : 'held'
  }
  let isLimit = false
  const decide = (seen: Evidence) => {
    const doubts = judge(seen)
    isLimit =
      doubts.length > 0 &&
      doubts.every(({ code }) => ['daily-limit', 'checked'].includes(code))
    return doubts
  }
  const { detail = '', kind = '', shown = '' } = judged.mark ?? {}
  const options = {
    canPublish: mayPublish('compose') && due.isUntouched !== false,
    dry: judged.dry,
    record: judged.record,
    shown,
    checkFlags: judged.checkFlags,
    // What it was written from is still what it was.
    ...(judged.mark && { mark: { detail, kind } }),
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
