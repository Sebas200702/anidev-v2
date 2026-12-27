/**
 * A model draft, or the plain template when no model answers.
 *
 * @module domains/news/services/composer/write
 */
import { writeNewsArticle } from '@ai/agents/news-writer'
import { toModelDraft } from '@news/mappers/news-draft'
import type { NewsDraft } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export interface Written {
  draft: NewsDraft | null
  quotaExhausted: boolean
}

export const writeDraft = async (story: StoryInput): Promise<Written> => {
  const result = await writeNewsArticle(story.input)
  if (result.ok) {
    try {
      const modelName = `${result.provider}/${result.model}`
      const draft = { ...toModelDraft(story, result.output), modelName }
      return { draft, quotaExhausted: false }
    } catch (error) {
      logger.warn({ err: error }, 'News model draft does not fit the body')
    }
  }
  return {
    draft: templateDraft(story),
    quotaExhausted: !result.ok && result.error.reason === 'exhausted',
  }
}
