/**
 * What the composer reads and writes. Only drafts are written.
 *
 * @module domains/news/repositories/news-draft/repository
 */
import type { NewsDraft } from '@news/types'
import { NEWS_LANGUAGE } from '@news/utils/story-input'
import { wrapDb } from '@shared/errors/db-errors'
import { findPendingIds, findStory } from './queries'
import type { Decide, ExistingArticle, GateOptions } from './types'
import { insertArticle, updateMachineDraft } from './writes'

export const newsDraftRepository = {
  readStory: (storyId: number) =>
    wrapDb('[NEWS_STORY]', {}, () => findStory(storyId, NEWS_LANGUAGE)),
  pendingStoryIds: (limit: number) =>
    wrapDb('[NEWS_PENDING]', {}, () => findPendingIds(limit)),
  insertDraft: (
    storyId: number,
    draft: NewsDraft,
    decide: Decide,
    options: GateOptions
  ) =>
    wrapDb('[NEWS_DRAFT_INSERT]', {}, () =>
      insertArticle(storyId, NEWS_LANGUAGE, draft, decide, options)
    ),
  replaceDraft: (
    storyId: number,
    article: ExistingArticle,
    draft: NewsDraft,
    isOverwrite: boolean,
    decide: Decide,
    options: GateOptions
  ) =>
    wrapDb('[NEWS_DRAFT_REPLACE]', {}, () =>
      updateMachineDraft(storyId, article, draft, isOverwrite, decide, options)
    ),
}
