/**
 * Stores a story whose main claim is missing or not new, for a person. No model is called and it
 * never publishes itself.
 *
 * @module domains/news/services/composer/placeholder
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { placeholderDraft } from '@news/utils/news-placeholder'
import type { StoryInput } from '@news/utils/story-input'
import { markOf } from './mark'
import { skip } from './skip'
import type { ComposeResult } from './types'

export const storePlaceholder = async (
  story: StoryRecord,
  built: StoryInput
): Promise<ComposeResult> => {
  const draft = placeholderDraft(built)
  const saved = await newsDraftRepository.insertDraft(
    story.id,
    draft,
    // Studio business waits with the doubtful ones, not with the thin ones.
    () => [
      {
        code: built.events[0] === 'business' ? 'type' : 'no-facts',
        detail: built.main.why,
      },
    ],
    { canPublish: false, shown: story.shown, mark: markOf(story) }
  )
  if (!saved) return skip(story.id, 'exists')
  return {
    status: 'stored',
    needsFacts: true,
    isPublished: false,
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: 'template',
    checkFlags: draft.checkFlags,
    quotaExhausted: false,
  }
}
