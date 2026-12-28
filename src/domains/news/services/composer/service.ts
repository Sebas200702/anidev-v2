/**
 * Writes the draft of one story. Never publishes.
 *
 * @module domains/news/services/composer/service
 */
import { composeLock } from '@news/cache/compose-lock'
import {
  type ExistingArticle,
  newsDraftRepository,
} from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import { blocker, type Mode } from './blocker'
import { templateDraft } from '@news/utils/news-template'
import { isBrief } from '@news/utils/story-input'
import { hasNewFacts, isOutdated, noteUnwritten } from './changed'
import { prepare } from './gate'
import { isKept, mayShorten } from './keep'
import { type LinkedStory, linkStory } from './link'
import { loadMaterial } from './material'
import { storePlaceholder } from './placeholder'
import { save } from './save'
import { skip } from './skip'
import { readStorySources } from './sources'
import type { ComposeResult } from './types'
import { writeDraft } from './write'

/** Nobody but a person asks a model twice about the same facts. */
const mayAsk = async ({ id, facts }: LinkedStory['story'], mode: Mode) =>
  mode !== 'compose' || (await composeLock.isFirstAsk(id, facts))

const compose = async (
  { story, unclear }: LinkedStory,
  previous: ExistingArticle | null,
  mode: Mode
): Promise<ComposeResult> => {
  const read = await readStorySources(await loadMaterial(story))
  // Outdated text goes at once; the rest waits for its pages.
  if (read.isWaiting && mode === 'compose' && !isOutdated(story)) {
    return skip(story.id, 'waiting')
  }
  const { built, sources } = read
  // Nothing to read behind the headline: no draft, until its facts change.
  if (!built.main.isFound && built.events[0] !== 'business') {
    return skip(story.id, 'too-few-facts')
  }
  // Studio business, or one sentence: no model, a person decides.
  if (!built.main.isFound || isBrief(built)) {
    return mayShorten(story, read, mode)
      ? storePlaceholder(story, built, unclear)
      : skip(story.id, 'too-few-facts')
  }
  const written = (await mayAsk(story, mode))
    ? await writeDraft(built, sources)
    : { draft: templateDraft(built), quotaExhausted: false }
  const { draft, quotaExhausted } = written
  if (isKept(story, previous, written, mode)) {
    return skip(story.id, 'no-model', quotaExhausted)
  }
  if (!draft) return skip(story.id, 'too-few-facts', quotaExhausted)
  // Only the run nobody asked for publishes by itself.
  const canPublish = mode === 'compose'
  const ready = await prepare(story, read, draft, canPublish, unclear)
  const saved = await save(story.id, previous, ready, mode)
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
