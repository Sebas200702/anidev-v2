/**
 * The held drafts a round judges again, before it writes new ones.
 *
 * @module domains/news/services/composer/recheck-due
 */
import { env } from '@config/env'
import { recheckAttempts } from '@news/cache/recheck'
import {
  type DueDraft,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import { DAILY_AUTO_LIMIT } from '@news/utils/news-doubts'
import { logger } from '@utils/logger-util'
import { recheckDraft } from './recheck'
import type { RecheckRun } from './types'

const isFull = async () =>
  (await newsDraftRepository.publishedToday()) >= DAILY_AUTO_LIMIT

/** @returns How one draft ended; `full` at the daily limit */
const judgeIfDue = async ({ id, storyId, facts, createdMs }: DueDraft) => {
  if (!(await recheckAttempts.due(id, facts, createdMs))) return 'left'
  if (await isFull()) return 'full'
  try {
    return await recheckDraft(storyId, id)
  } catch (error) {
    const reason = (error as Error).name
    logger.warn({ reason, storyId }, 'News recheck failed')
    return 'left'
  }
}

/**
 * Nothing is due unless drafts may publish themselves. A spent quota ends it:
 * the next ones would fail too.
 *
 * @param limit - Drafts judged at most
 */
export const recheckDue = async (limit: number): Promise<RecheckRun> => {
  const run = { checked: 0, published: 0 }
  if (env.NEWS_AUTO_PUBLISH !== 'true') return run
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
