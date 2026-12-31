/**
 * The history of an article, read only; editor code alone may ask for it.
 *
 * @module domains/news/repositories/news-event/repository
 */
import { wrapDb } from '@shared/errors/db-errors'
import * as queries from './queries'

export const newsEventRepository = {
  history: (articleId: number) =>
    wrapDb('[NEWS_HISTORY]', {}, () => queries.findHistory(articleId)),
  readPages: (articleId: number) =>
    wrapDb('[NEWS_READ_PAGES]', {}, () => queries.findReadPages(articleId)),
  decisions: () => wrapDb('[NEWS_DECISIONS]', {}, queries.countDecisions),
}
