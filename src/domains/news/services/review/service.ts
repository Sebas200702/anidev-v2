/**
 * Everything an editor does to an article. Callers check the editor first
 * (`editorRoute`).
 *
 * @module domains/news/services/review/service
 */
import type { NewsContent } from '@news/utils/editor-body'
import { saveArticle } from './save'
import { statusChanges } from './status'
import { writeActions } from './write'

export const reviewService = {
  save: (id: number, content: NewsContent) => saveArticle(id, content),
  publish: (id: number, content: NewsContent, editorId: string) =>
    saveArticle(id, content, editorId),
  ...statusChanges,
  ...writeActions,
}
