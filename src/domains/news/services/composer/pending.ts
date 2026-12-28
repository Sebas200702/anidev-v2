/**
 * @module domains/news/services/composer/pending
 */
import { thinStories } from '@news/cache/recheck'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { OUTLET_HOSTS } from '@news/services/source-pages'
import { buildStoryInput, isBrief } from '@news/utils/story-input'
import { loadMaterial } from './material'
import { freshMinute } from './pace'
import { recheckDue } from './recheck-due'
import { composeStory } from './service'
import { sweepHeld } from './sweep'
import { logger } from '@utils/logger-util'
import type { ComposePreview, ComposeRun } from './types'

const DEFAULT_LIMIT = 5
const MAX_LIMIT = 20
/** Thin stories are skipped for free, so a run looks past them. */
const SCAN_FACTOR = 10

const clamp = (limit: number) =>
  Math.min(MAX_LIMIT, Math.max(1, Math.trunc(limit) || DEFAULT_LIMIT))

/** Only to remember the thin ones: without them a run goes on as before. */
const marksOf = async (ids: number[]) => {
  try {
    return await newsDraftRepository.unwrittenMarks(ids)
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'News thin marks not read')
    return new Map<number, string>()
  }
}

/**
 * Judges the held drafts that are due, then drafts the stories without an
 * article, those with most to tell first, one at a time, and ends the drafts
 * nobody will review.
 */
export const composePending = async ({
  limit = DEFAULT_LIMIT,
}: {
  limit?: number
} = {}): Promise<ComposeRun> => {
  const wanted = clamp(limit)
  const rechecks = await recheckDue(wanted)
  const run: ComposeRun = { results: [], stopped: null, rechecks }
  const thin = await thinStories.list()
  const ids = await newsDraftRepository.pendingStoryIds(
    wanted * SCAN_FACTOR,
    OUTLET_HOSTS,
    ...(thin.length ? [thin] : [])
  )
  const marks = await marksOf(ids)
  let stored = 0
  for (const id of ids) {
    // Between stories, never under the lock of one.
    await freshMinute()
    const result = await composeStory(id)
    run.results.push(result)
    if (result.quotaExhausted) return { ...run, stopped: 'quota' }
    const mark = marks.get(id)
    if (
      mark &&
      result.status !== 'stored' &&
      result.reason === 'too-few-facts'
    ) {
      await thinStories.add(id, mark)
    }
    // A story left for a person cost nothing and fills no place.
    const isWritten = result.status === 'stored' && !result.needsFacts
    if (isWritten && ++stored === wanted) break
  }
  return sweepHeld(run, wanted, wanted * SCAN_FACTOR)
}

/** What `composePending` would send to the writer; no AI call, no write. */
export const previewPending = async ({
  limit = DEFAULT_LIMIT,
}: {
  limit?: number
} = {}): Promise<ComposePreview[]> => {
  const previews: ComposePreview[] = []
  const ids = await newsDraftRepository.pendingStoryIds(
    clamp(limit),
    OUTLET_HOSTS
  )
  for (const storyId of ids) {
    const story = await newsDraftRepository.readStory(storyId)
    if (!story) continue
    const built = buildStoryInput(await loadMaterial(story))
    previews.push({
      storyId,
      input: built.main.isFound && !isBrief(built) ? built.input : null,
    })
  }
  return previews
}
