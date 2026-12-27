/**
 * The second reading of a model draft, against the same pages. Anything
 * unexpected is `failed`.
 *
 * @module domains/news/services/composer/reading
 */
import { checkNewsArticle } from '@ai/agents/news-checker'
import { pageLines } from '@ai/tools'
import type { NewsDraft } from '@news/types'
import type { Reading } from '@news/utils/news-doubts'
import { sentencesOf } from '@news/utils/news-doubts/sentences'
import { logger } from '@utils/logger-util'
import type { StorySources } from './sources'

export const textsOf = ({ title, standfirst, body }: NewsDraft) => [
  title,
  standfirst,
  ...body.flatMap((block) => {
    if (block.type === 'list') return block.items
    return block.type === 'paragraph' || block.type === 'heading'
      ? [block.text]
      : []
  }),
]

export const readAgain = async (
  { pages, readerProvider }: StorySources,
  catalog: { text: string }[],
  draft: NewsDraft
): Promise<Reading> => {
  try {
    const [writerProvider, ...name] = draft.modelName?.split('/') ?? []
    const writerModel = name.join('/')
    if (!writerModel) return { status: 'failed' }
    const sentences = sentencesOf(textsOf(draft))
    const result = await checkNewsArticle(
      {
        sources: pages.flatMap(pageLines),
        catalog: catalog.map(({ text }) => text),
        sentences,
      },
      { readerProvider, writerProvider, writerModel }
    )
    if (!result.ok) return { status: 'failed' }
    // Excluded already; who read or wrote never confirms itself.
    if ([writerProvider, readerProvider].includes(result.provider)) {
      return { status: 'failed' }
    }
    const { agrees, wrong } = result.output
    const quotes = [...new Set(wrong)].map((number) => sentences[number - 1])
    // A "no" that names nothing, or no sentence of ours, tells nothing.
    if (quotes.includes(undefined as never) || (!agrees && !quotes.length)) {
      return { status: 'failed' }
    }
    return {
      status: 'read',
      findings: quotes.map((quote) => ({
        kind: 'claim',
        quote,
        reason: 'The second reader does not find this in the sources',
      })),
    }
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Second reading failed')
    return { status: 'failed' }
  }
}
