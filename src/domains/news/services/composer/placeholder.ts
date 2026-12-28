/**
 * Stores what no model writes: the business news of a studio, or a brief of one
 * sentence. It waits for a person and never publishes itself.
 *
 * @module domains/news/services/composer/placeholder
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { deceasedDoubts, type Doubt } from '@news/utils/news-doubts'
import { briefDraft, placeholderDraft } from '@news/utils/news-placeholder'
import type { StoryInput } from '@news/utils/story-input'
import { markOf } from './mark'
import { skip } from './skip'
import type { ComposeResult } from './types'

/** Studio business waits with the doubtful ones, not with the thin ones. */
const doubtOf = ({ main }: StoryInput): Doubt =>
  main.isFound
    ? { code: 'no-facts', kind: 'brief' }
    : { code: 'type', detail: main.why }

export const storePlaceholder = async (
  story: StoryRecord,
  built: StoryInput,
  unclearEntry?: string,
  /** Why it is never published: nobody has to look at it. */
  discarded?: { reason: string; notes?: Doubt[] }
): Promise<ComposeResult> => {
  const { article } = story
  const draft = built.main.isFound ? briefDraft(built) : placeholderDraft(built)
  const decide = (): Doubt[] => [
    { ...doubtOf(built), ...(discarded && { detail: discarded.reason }) },
    ...(discarded?.notes ?? []),
    ...deceasedDoubts(built.deceased),
    ...(unclearEntry
      ? [{ code: 'no-entry' as const, detail: unclearEntry }]
      : []),
  ]
  const options = {
    canPublish: false,
    isAutomatic: true,
    shown: story.shown,
    mark: markOf(story),
    ...(discarded && { isFinal: () => true }),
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
    ...(saved.isDiscarded && { isDiscarded: true as const }),
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: 'template',
    checkFlags: draft.checkFlags,
    quotaExhausted: false,
  }
}
