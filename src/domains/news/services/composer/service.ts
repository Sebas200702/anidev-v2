/**
 * Writes the draft of one story. Never publishes.
 *
 * @module domains/news/services/composer/service
 */
import { composeLock } from '@news/cache/compose-lock'
import {
  type ExistingArticle,
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import { blocker, type Mode } from './blocker'
import { hasNewFacts, noteUnwritten } from './changed'
import { prepare } from './gate'
import { loadMaterial } from './material'
import { storePlaceholder } from './placeholder'
import { skip } from './skip'
import { readStorySources } from './sources'
import type { ComposeResult } from './types'
import { writeDraft } from './write'

const compose = async (
  story: StoryRecord,
  previous: ExistingArticle | null,
  mode: Mode
): Promise<ComposeResult> => {
  const read = await readStorySources(await loadMaterial(story))
  const { built, sources } = read
  // Nothing new behind the headline, no model: a person gets the sources.
  if (!built.main.isFound) {
    return previous
      ? skip(story.id, 'too-few-facts')
      : storePlaceholder(story, built)
  }
  const { draft, quotaExhausted } = await writeDraft(built, sources)
  const isWorthKeeping = previous && previous.composedBy !== 'template'
  if (isWorthKeeping && draft?.composedBy !== 'model') {
    return skip(story.id, 'no-model', quotaExhausted)
  }
  if (!draft) return skip(story.id, 'too-few-facts', quotaExhausted)
  // Only the run nobody asked for publishes by itself.
  const canPublish = mode === 'compose'
  const ready = await prepare(story, read, draft, canPublish)
  const saved = previous
    ? await newsDraftRepository.replaceDraft(
        story.id,
        previous,
        ready.draft,
        mode === 'overwrite',
        ready.decide,
        ready.options
      )
    : await newsDraftRepository.insertDraft(
        story.id,
        ready.draft,
        ready.decide,
        ready.options
      )
  if (!saved) {
    return skip(story.id, previous ? 'changed' : 'exists', quotaExhausted)
  }
  if (saved.isPublished) await newsPublicChange(saved)
  return {
    status: 'stored',
    isPublished: saved.isPublished,
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: draft.composedBy,
    checkFlags: draft.checkFlags,
    quotaExhausted,
  }
}

/** The story is read under the lock, so a late caller sees the draft. */
const locked = async (
  storyId: number,
  mode: Mode,
  version?: string
): Promise<ComposeResult> => {
  const token = await composeLock.take(storyId)
  if (!token) return skip(storyId, 'busy')
  try {
    const story = await newsDraftRepository.readStory(storyId)
    if (!story) return skip(storyId, 'not-found')
    const isAutomatic = mode === 'compose'
    const isDue = isAutomatic && (await hasNewFacts(story))
    const reason = blocker(story.article, mode, isDue)
    if (reason) return skip(storyId, reason)
    if (version && story.article?.updatedAt !== version) {
      return skip(storyId, 'changed')
    }
    // A placeholder is replaced once the facts arrive.
    const previous = story.article
    const result = await compose(story, previous, mode)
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
  locked(storyId, overwrite ? 'overwrite' : 'recompose', version)
