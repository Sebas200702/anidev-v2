/**
 * A model draft, or the plain template when no model answers.
 *
 * @module domains/news/services/composer/write
 */
import { type NewsArticle, writeNewsArticle } from '@ai/agents/news-writer'
import type { SourcePage } from '@ai/tools'
import { toModelDraft } from '@news/mappers/news-draft'
import type { NewsDraft } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import { copiesSource } from '@news/utils/source-claims'
import type { StorySources } from './sources'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'

export interface Written {
  draft: NewsDraft | null
  quotaExhausted: boolean
}

const namesOf = ({ work, subject, eventName, claims }: StoryInput) =>
  [
    work,
    subject,
    eventName,
    ...claims.flatMap((claim) => {
      if (claim.kind === 'song') return [claim.song.song, claim.song.artist]
      return 'text' in claim ? claim.text.split(': ') : []
    }),
  ].filter((name): name is string => !!name)

const isCopied = (story: StoryInput, draft: NewsArticle, pages: SourcePage[]) =>
  copiesSource(
    [draft.headline, draft.standfirst, ...draft.body.map(({ text }) => text)],
    pages.flatMap(({ paragraphs }) => paragraphs),
    namesOf(story)
  )

/** @param sources - What the draft may not repeat; the writer never sees it */
export const writeDraft = async (
  story: StoryInput,
  sources: StorySources | null = null
): Promise<Written> => {
  const result = await writeNewsArticle(story.input, {
    // The other private provider is kept for reading the draft again.
    fallback: sources?.readerProvider,
  })
  if (result.ok && isCopied(story, result.output, sources?.pages ?? [])) {
    logger.warn('News model draft repeats its source')
  } else if (result.ok) {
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
