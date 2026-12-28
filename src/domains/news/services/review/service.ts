/**
 * Everything an editor does to an article. Callers check the editor first
 * (`editorRoute`).
 *
 * @module domains/news/services/review/service
 */
import type { NewsContent, NewsPublish } from '@news/utils/editor-body'
import { checkArticle } from './check'
import { publishArticle } from './publish'
import { saveArticle } from './save'
import { statusChanges } from './status'
import { writeActions } from './write'

export const reviewService = {
  save: (id: number, content: NewsContent, editorId?: string) =>
    saveArticle(id, content, editorId),
  publish: (id: number, input: NewsPublish, editorId: string) =>
    publishArticle(id, input, editorId),
  ...statusChanges,
  ...writeActions,
  check: checkArticle,
}
