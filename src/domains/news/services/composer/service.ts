/**
 * Writes the article of one story, one caller at a time.
 *
 * @module domains/news/services/composer/service
 */
import { composeLock } from '@news/cache/compose-lock'
import { newsDraftRepository } from '@news/repositories/news-draft'
import { blocker, type Mode } from './blocker'
import { hasNewFacts, noteUnwritten } from './changed'
import { compose } from './compose'
import { linkStory } from './link'
import { skip } from './skip'
import type { ComposeResult } from './types'

/** The story is read under the lock, so a late caller sees the draft. */
const locked = async (
  storyId: number,
  mode: Mode,
  { version, isHeld }: { version?: string; isHeld?: boolean } = {}
): Promise<ComposeResult> => {
  const token = await composeLock.take(storyId)
  if (!token) return skip(storyId, 'busy')
  try {
    const story = await newsDraftRepository.readStory(storyId)
    if (!story) return skip(storyId, 'not-found')
    const isAutomatic = mode === 'compose'
    const isDue = isAutomatic && (await hasNewFacts(story))
    const reason = blocker(story.article, mode, isDue || isHeld)
    if (reason) return skip(storyId, reason)
    if (version && story.article?.updatedAt !== version) {
      return skip(storyId, 'changed')
    }
    const previous = story.article
    // Only for the draft nobody touched: an editor chooses its own link.
    const linked = isAutomatic ? await linkStory(story) : { story }
    const result = await compose(linked, previous, mode)
    await noteUnwritten(story, result, { isAutomatic, isDue })
    return result
  } finally {
    await composeLock.release(storyId, token)
  }
}

/** Stores one English draft for a story that has no article yet. */
export const composeStory = (storyId: number): Promise<ComposeResult> =>
  locked(storyId, 'compose')

/**
 * Ends a machine draft nobody will review: written again by the rules of a new
 * story, or given up. A draft a person touched is left alone.
 */
export const retryHeld = (storyId: number): Promise<ComposeResult> =>
  locked(storyId, 'compose', { isHeld: true })

/**
 * Rewrites a draft of a model or the template, when a person asks.
 * `overwrite` also replaces a draft a person edited or once approved; pass it
 * only after that person confirmed.
 */
export const recomposeStory = (
  storyId: number,
  {
    overwrite = false,
    version,
  }: {
    overwrite?: boolean
    /** An editor's: a draft saved since is left alone. */
    version?: string
  } = {}
): Promise<ComposeResult> =>
  locked(storyId, overwrite ? 'overwrite' : 'recompose', { version })
