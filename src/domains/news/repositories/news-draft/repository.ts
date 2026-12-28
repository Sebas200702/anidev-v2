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
import { findHeldIds } from './held'
import { writeAsked, writeFactsMark } from './marks'
import { findPendingIds, findStory } from './queries'
import { findDueDrafts, findUnwrittenMarks, settleDueDraft } from './recheck'
import { countPublishedToday } from './settle'
import type {
  Decide,
  DueDraft,
  ExistingArticle,
  FactsMark,
  GateOptions,
} from './types'
import { insertArticle, updateMachineDraft } from './writes'

export const newsDraftRepository = {
  readStory: (storyId: number) =>
    wrapDb('[NEWS_STORY]', {}, () => findStory(storyId, NEWS_LANGUAGE)),
  /**
   * @param hosts - Outlets whose full articles are read
   * @param skipped - Left out while they keep this mark
   */
  pendingStoryIds: (
    limit: number,
    hosts: readonly string[] = [],
    skipped: readonly { id: number; mark: string }[] = []
  ) =>
    wrapDb('[NEWS_PENDING]', {}, () => findPendingIds(limit, hosts, skipped)),
  unwrittenMarks: (ids: number[]) =>
    wrapDb('[NEWS_UNWRITTEN]', {}, () => findUnwrittenMarks(ids)),
  /** @param storyId - Only of this story */
  dueDrafts: (storyId?: number) =>
    wrapDb('[NEWS_DUE]', {}, () => findDueDrafts(NEWS_LANGUAGE, storyId)),
  settleDue: (
    storyId: number,
    article: DueDraft,
    decide: Decide,
    options: GateOptions
  ) =>
    wrapDb('[NEWS_DUE_SETTLE]', {}, () =>
      settleDueDraft(storyId, article, decide, options)
    ),
  /** Drafts nobody will review, oldest first. */
  heldStoryIds: (limit: number) =>
    wrapDb('[NEWS_HELD]', {}, () => findHeldIds(NEWS_LANGUAGE, limit)),
  readCandidates: (refs: CandidateRef[]) =>
    wrapDb('[NEWS_CANDIDATES]', {}, async () => ({
      found: await findCandidates(refs),
      kin: await findKinship(refs),
    })),
  linkMain: (...args: Parameters<typeof linkMain>) =>
    wrapDb('[NEWS_LINK]', {}, () => linkMain(...args)),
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
