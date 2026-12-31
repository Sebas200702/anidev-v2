/**
 * A model draft, or the plain template when no model answers.
 *
 * @module domains/news/services/composer/write
 */
import { writeNewsArticle } from '@ai/agents/news-writer'
import { toModelDraft } from '@news/mappers/news-draft'
import type { NewsDraft } from '@news/types'
import { tellsEventAsStart } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { authorAgain, inOwnWords } from './own-words'
import { preparePage } from './page-draft'
import type { StorySources } from './sources'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export interface Written {
  draft: NewsDraft | null
  quotaExhausted: boolean
  /** The model told an event as a premiere twice: the plain draft stands. */
  isMisdated?: boolean
}

const writeOnce = async (story: StoryInput): Promise<Written> => {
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

const isMisdated = (story: StoryInput, draft: NewsDraft | null) =>
  draft?.composedBy === 'model' && tellsEventAsStart(story, draft.checkFlags)

const misdated = (story: StoryInput, quotaExhausted = false): Written => {
  logger.warn('News model draft tells an event as a premiere')
  return { draft: templateDraft(story), quotaExhausted, isMisdated: true }
}

const plain = (story: StoryInput): Written => ({
  draft: templateDraft(story),
  quotaExhausted: false,
})

/**
 * The article the pages were read with, else one written from the facts alone,
 * which is asked once more when the date of an event was given to a season or a
 * release.
 *
 * @param sources - The pages, and the article of their reading
 * @param isAnswered - Its pages had their request: nobody is asked again
 */
export const writeDraft = async (
  story: StoryInput,
  sources: StorySources | null = null,
  isAnswered = false
): Promise<Written> => {
  if (sources?.article) {
    const { article, tried } = await inOwnWords(story, sources, sources.article)
    const first = await preparePage(story, sources, article)
    const draft = first && !first.isPoor ? first.build() : null
    if (draft) return { draft, quotaExhausted: false }
    // Too little of it is true: the next model is asked, once an article.
    const next =
      tried.length > 1
        ? null
        : await authorAgain(story, sources, article, tried)
    const second = next && (await preparePage(story, sources, next))
    const other = (second ?? first)?.build()
    return other ? { draft: other, quotaExhausted: false } : plain(story)
  }
  if (sources || isAnswered) return plain(story)
  const first = await writeOnce(story)
  if (!isMisdated(story, first.draft)) return first
  const second = await writeOnce(story)
  const { draft, quotaExhausted } = second
  if (draft?.composedBy === 'model' && !isMisdated(story, draft)) return second
  return misdated(story, quotaExhausted)
}
