/**
 * What the composer reads and writes. Only drafts are written.
 *
 * @module domains/news/repositories/news-draft/repository
 */
import { db } from '@db/client'
import type { NewsDraft } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import type { CandidateRef } from '@news/utils/story-candidates'
import { NEWS_LANGUAGE } from '@news/utils/story-input'
import { wrapDb } from '@shared/errors/db-errors'
import { findCandidates, findKinship, linkMain } from './candidates'
import { writeAsked, writeFactsMark } from './marks'
import { findPendingIds, findStory } from './queries'
import { countPublishedToday } from './settle'
import type { Decide, ExistingArticle, FactsMark, GateOptions } from './types'
import { insertArticle, updateMachineDraft } from './writes'

export const newsDraftRepository = {
  readStory: (storyId: number) =>
    wrapDb('[NEWS_STORY]', {}, () => findStory(storyId, NEWS_LANGUAGE)),
  /** @param hosts - Outlets whose full articles are read */
  pendingStoryIds: (limit: number, hosts: readonly string[] = []) =>
    wrapDb('[NEWS_PENDING]', {}, () => findPendingIds(limit, hosts)),
  readCandidates: (refs: CandidateRef[]) =>
    wrapDb('[NEWS_CANDIDATES]', {}, async () => ({
      found: await findCandidates(refs),
      kin: await findKinship(refs),
    })),
  linkMain: (storyId: number, entry: CandidateRef) =>
    wrapDb('[NEWS_LINK]', {}, () => linkMain(storyId, entry)),
  publishedToday: () =>
    wrapDb('[NEWS_PUBLISHED_TODAY]', {}, () => countPublishedToday(db)),
  markFacts: (
    articleId: number,
    mark: FactsMark,
    isChanged: boolean,
    deceased: Doubt[]
  ) =>
    wrapDb('[NEWS_DRAFT_MARK]', {}, () =>
      writeFactsMark(articleId, mark, isChanged, deceased)
    ),
  markAsked: (articleId: number) =>
    wrapDb('[NEWS_DRAFT_ASKED]', {}, () => writeAsked(articleId)),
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
