/**
 * The second reading of a model draft. Anything unexpected is `failed`.
 *
 * @module domains/news/services/composer/reading
 */
import { checkNewsArticle } from '@ai/agents/news-checker'
import type { NewsDraft } from '@news/types'
import type { Reading } from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export const readAgain = async (
  { facts, catalog }: Pick<StoryInput['input'], 'facts' | 'catalog'>,
  draft: NewsDraft
): Promise<Reading> => {
  const paragraphs = draft.body.flatMap((block) => {
    if (block.type === 'list') return block.items
    return block.type === 'paragraph' || block.type === 'heading'
      ? [block.text]
      : []
  })
  try {
    const [writerProvider, ...name] = draft.modelName?.split('/') ?? []
    const writerModel = name.join('/')
    if (!writerModel) return { status: 'failed' }
    const { title: headline, standfirst } = draft
    const result = await checkNewsArticle(
      {
        facts: [...facts, ...catalog],
        article: { headline, standfirst, paragraphs },
      },
      { writerProvider, writerModel }
    )
    if (!result.ok) return { status: 'failed' }
    const { agrees, findings } = result.output
    // A "no" that names nothing tells nothing.
    if (!agrees && findings.length === 0) return { status: 'failed' }
    return { status: 'read', findings }
  } catch (error) {
    logger.warn({ err: error }, 'News second reading failed')
    return { status: 'failed' }
  }
}
