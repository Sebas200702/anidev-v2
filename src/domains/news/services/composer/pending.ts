/**
 * @module domains/news/services/composer/pending
 */
import { newsDraftRepository } from '@news/repositories/news-draft'
import { OUTLET_HOSTS } from '@news/services/source-pages'
import { buildStoryInput, isBrief } from '@news/utils/story-input'
import { loadMaterial } from './material'
import { composeStory } from './service'
import type { ComposePreview, ComposeRun } from './types'

const DEFAULT_LIMIT = 5
const MAX_LIMIT = 20
/** Thin stories are skipped for free, so a run looks past them. */
const SCAN_FACTOR = 10

const clamp = (limit: number) =>
  Math.min(MAX_LIMIT, Math.max(1, Math.trunc(limit) || DEFAULT_LIMIT))

/** Drafts the stories without an article, those with most to tell first, one at a time. */
export const composePending = async ({
  limit = DEFAULT_LIMIT,
}: {
  limit?: number
} = {}): Promise<ComposeRun> => {
  const wanted = clamp(limit)
  const run: ComposeRun = { results: [], stopped: null }
  const ids = await newsDraftRepository.pendingStoryIds(
    wanted * SCAN_FACTOR,
    OUTLET_HOSTS
  )
  let stored = 0
  for (const id of ids) {
    const result = await composeStory(id)
    run.results.push(result)
    if (result.quotaExhausted) return { ...run, stopped: 'quota' }
    // A story left for a person cost nothing and fills no place.
    const isWritten = result.status === 'stored' && !result.needsFacts
    if (isWritten && ++stored === wanted) break
  }
  return run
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
