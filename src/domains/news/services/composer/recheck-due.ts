/**
 * The stored drafts a round reads, before it writes new ones.
 *
 * @module domains/news/services/composer/recheck-due
 */
import { recheckAttempts } from '@news/cache/recheck'
import {
  type DueDraft,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import { logger } from '@utils/logger-util'
import { isAutoOn, isDayFull } from './auto'
import { isLeftUnread } from './for-a-person'
import { recheckDraft } from './recheck'
import type { RecheckRun } from './types'

/** @returns How one draft ended; `full` at the daily limit */
const judgeIfDue = async (draft: DueDraft) => {
  const { id, storyId, facts, createdMs } = draft
  if (isLeftUnread(draft)) return 'left'
  if (!(await recheckAttempts.due(id, facts, createdMs))) return 'left'
  if (isAutoOn() && (await isDayFull())) return 'full'
  try {
    return await recheckDraft(storyId, id)
  } catch (error) {
    const reason = (error as Error).name
    logger.warn({ reason, storyId }, 'News recheck failed')
    return 'left'
  }
}

/**
 * For whoever decides, person or system, with the switch on or off. A spent
 * quota ends it: the next ones would fail too.
 *
 * @param limit - Drafts judged at most
 */
export const recheckDue = async (limit: number): Promise<RecheckRun> => {
  const run = { checked: 0, published: 0 }
  for (const due of await newsDraftRepository.dueDrafts()) {
    if (run.checked >= limit) break
    const outcome = await judgeIfDue(due)
    if (outcome === 'full' || outcome === 'spent') break
    if (outcome === 'left') continue
    run.checked++
    if (outcome === 'published') run.published++
  }
  return run
}
