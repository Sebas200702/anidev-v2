/**
 * What the review queue reads and writes, drafts included. Only editor code
 * may import it.
 *
 * @module domains/news/repositories/news-review/repository
 */
import { wrapDb } from '@shared/errors/db-errors'
import * as queries from './queries'
import type { ArticleStatus, ReviewWrite } from './types'
import { moveArticle, writeArticle } from './writes'

export const newsReviewRepository = {
  readArticle: (id: number) =>
    wrapDb('[NEWS_REVIEW_READ]', {}, () => queries.findArticle(id)),
  readLinks: (storyId: number) =>
    wrapDb('[NEWS_REVIEW_LINKS]', {}, () => queries.findLinks(storyId)),
  readSignals: (storyId: number) =>
    wrapDb('[NEWS_REVIEW_SIGNALS]', {}, () => queries.findSignals(storyId)),
  readShown: (storyId: number) =>
    wrapDb('[NEWS_REVIEW_SHOWN]', {}, () => queries.findShown(storyId)),
  hasAdultLink: (storyId: number) =>
    wrapDb('[NEWS_REVIEW_ADULT]', {}, () => queries.findAdultLink(storyId)),
  listDraftIds: (limit: number) =>
    wrapDb('[NEWS_REVIEW_QUEUE]', {}, () => queries.findDraftIds(limit)),
  listThinIds: (limit: number) =>
    wrapDb('[NEWS_REVIEW_THIN]', {}, () => queries.findThinIds(limit)),
  listPublished: (limit: number) =>
    wrapDb('[NEWS_REVIEW_PUBLISHED]', {}, () => queries.findPublished(limit)),
  write: (input: ReviewWrite) =>
    wrapDb('[NEWS_REVIEW_WRITE]', {}, () => writeArticle(input)),
  transition: (
    id: number,
    version: string,
    from: ArticleStatus,
    to: ArticleStatus,
    editorId?: string
  ) =>
    wrapDb('[NEWS_REVIEW_STATUS]', {}, () =>
      moveArticle(id, version, from, to, editorId)
    ),
}
