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
import { buildStoryInput } from '@news/utils/story-input'
import { loadMaterial } from './material'
import type { ComposeResult, ComposeSkipReason } from './types'
import { writeDraft } from './write'

const isMachineDraft = (article: ExistingArticle) =>
  article.status === 'draft' &&
  article.composedBy !== 'person' &&
  article.approvedAt === null

type Mode = 'compose' | 'recompose' | 'overwrite'

/** Why this call may not write; `null` when it may. */
const blocker = (
  article: ExistingArticle | null,
  mode: Mode
): ComposeSkipReason | null => {
  if (mode === 'compose') return article ? 'exists' : null
  if (!article) return 'not-found'
  const mayReplace =
    mode === 'overwrite' ? article.status === 'draft' : isMachineDraft(article)
  return mayReplace ? null : 'not-replaceable'
}

const skip = (
  storyId: number,
  reason: ComposeSkipReason,
  quotaExhausted = false
): ComposeResult => ({
  status: 'skipped',
  storyId,
  reason,
  quotaExhausted,
})

const compose = async (
  story: StoryRecord,
  previous: ExistingArticle | null,
  isOverwrite: boolean
): Promise<ComposeResult> => {
  const built = buildStoryInput(await loadMaterial(story))
  const { facts, catalog } = built.input
  if (facts.length === 0) return skip(story.id, 'no-facts')
  // A headline alone would make a headline-only item.
  if (facts.length + catalog.length < 2) {
    return skip(story.id, 'too-few-facts')
  }
  const { draft, quotaExhausted } = await writeDraft(built)
  const isWorthKeeping = previous && previous.composedBy !== 'template'
  if (isWorthKeeping && draft?.composedBy !== 'model') {
    return skip(story.id, 'no-model', quotaExhausted)
  }
  if (!draft) return skip(story.id, 'too-few-facts', quotaExhausted)
  const saved = previous
    ? await newsDraftRepository.replaceDraft(
        story.id,
        previous,
        draft,
        isOverwrite
      )
    : await newsDraftRepository.insertDraft(story.id, draft)
  if (!saved) {
    return skip(story.id, previous ? 'changed' : 'exists', quotaExhausted)
  }
  return {
    status: 'stored',
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: draft.composedBy,
    checkFlags: draft.checkFlags,
    quotaExhausted,
  }
}

/** The story is read under the lock, so a late caller sees the draft. */
const locked = async (storyId: number, mode: Mode): Promise<ComposeResult> => {
  const token = await composeLock.take(storyId)
  if (!token) return skip(storyId, 'busy')
  try {
    const story = await newsDraftRepository.readStory(storyId)
    if (!story) return skip(storyId, 'not-found')
    const reason = blocker(story.article, mode)
    if (reason) return skip(storyId, reason)
    const previous = mode === 'compose' ? null : story.article
    return await compose(story, previous, mode === 'overwrite')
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
  { overwrite = false }: { overwrite?: boolean } = {}
): Promise<ComposeResult> =>
  locked(storyId, overwrite ? 'overwrite' : 'recompose')
