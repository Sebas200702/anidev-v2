/**
 * Reads the changed text of one stored article and keeps what was said of it.
 *
 * @module domains/news/services/composer/check-stored
 */
import { newsDraftRepository } from '@news/repositories/news-draft'
import { newsBodySchema } from '@news/schemas'
import type { Doubt } from '@news/utils/news-doubts'
import { checkText } from './check-text'

export interface StoredText {
  id: number
  storyId: number
  title: string
  standfirst: string
  body: unknown
  modelName: string | null
  doubts: Doubt[]
  updatedAt: string
  marked?: string
}

export type StoredCheck =
  | 'checked'
  | 'nothing'
  | 'no-answer'
  | 'out-of-quota'
  /** Saved or read by somebody else meanwhile. */
  | 'changed'

export const checkStoredText = async (
  article: StoredText,
  editorId?: string
): Promise<StoredCheck> => {
  const { id, storyId, updatedAt, marked } = article
  const story = await newsDraftRepository.readStory(storyId)
  if (!story) return 'nothing'
  const body = newsBodySchema.parse(article.body)
  const result = await checkText(story, { ...article, body })
  if (result.status === 'nothing') return 'nothing'
  if (result.status === 'no-answer') {
    return result.isOutOfQuota ? 'out-of-quota' : 'no-answer'
  }
  const isKept = await newsDraftRepository.writeCheck({
    articleId: id,
    storyId,
    version: updatedAt,
    marked,
    doubts: result.doubts,
    editorId,
    details: result.details,
  })
  return isKept ? 'checked' : 'changed'
}
