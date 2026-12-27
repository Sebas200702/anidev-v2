/**
 * Stores what no model writes: a story without its main claim, or a brief of
 * one sentence. It waits for a person and never publishes itself.
 *
 * @module domains/news/services/composer/placeholder
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import type { Doubt } from '@news/utils/news-doubts'
import { briefDraft, placeholderDraft } from '@news/utils/news-placeholder'
import type { StoryInput } from '@news/utils/story-input'
import { markOf } from './mark'
import { skip } from './skip'
import type { ComposeResult } from './types'

const doubtOf = ({ main, events }: StoryInput): Doubt => {
  if (main.isFound) return { code: 'no-facts', kind: 'brief' }
  // Studio business waits with the doubtful ones, not with the thin ones.
  const code = events[0] === 'business' ? 'type' : 'no-facts'
  return { code, detail: main.why }
}

export const storePlaceholder = async (
  story: StoryRecord,
  built: StoryInput,
  unclearEntry?: string
): Promise<ComposeResult> => {
  const { article } = story
  const draft = built.main.isFound ? briefDraft(built) : placeholderDraft(built)
  const decide = (): Doubt[] => [
    doubtOf(built),
    ...(unclearEntry
      ? [{ code: 'no-entry' as const, detail: unclearEntry }]
      : []),
  ]
  const options = {
    canPublish: false,
    isAutomatic: true,
    shown: story.shown,
    mark: markOf(story),
  }
  const saved = article
    ? await newsDraftRepository.replaceDraft(
        story.id,
        article,
        draft,
        false,
        decide,
        options
      )
    : await newsDraftRepository.insertDraft(story.id, draft, decide, options)
  if (!saved) return skip(story.id, article ? 'changed' : 'exists')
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
