/**
 * Ends the machine drafts left held from before the switch, or by a round that
 * could not store its decision. Nobody else will look at them.
 *
 * @module domains/news/services/composer/sweep
 */
import { env } from '@config/env'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { freshMinute } from './pace'
import { retryHeld } from './service'
import type { ComposeRun } from './types'

/**
 * @param limit - Drafts written again at most; giving one up costs no model
 * @param scanned - Drafts looked at, for most of them may only be waiting
 */
export const sweepHeld = async (
  run: ComposeRun,
  limit: number,
  scanned: number
): Promise<ComposeRun> => {
  if (env.NEWS_AUTO_PUBLISH !== 'true') return run
  let written = 0
  for (const id of await newsDraftRepository.heldStoryIds(scanned)) {
    await freshMinute()
    const result = await retryHeld(id)
    run.results.push(result)
    if (result.quotaExhausted) return { ...run, stopped: 'quota' }
    const isWritten = result.status === 'stored' && !result.needsFacts
    if (isWritten && ++written === limit) break
  }
  return run
}
