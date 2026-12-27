/**
 * A second reading of a news draft against its source pages, by the private
 * provider that did not read them first, nor wrote the draft.
 *
 * @module domains/ai/agents/news-checker/agent
 */
import type { AiResult } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { lineBlock } from '@ai/tools/line-block'
import { runLines } from '@ai/agents/news-writer/lines'
import { TRAINING_PROVIDERS } from '@ai/agents/news-reader/private-providers'
import type { z } from 'zod'
import { familyOf, relativesOf } from './family'
import { NEWS_CHECKER_INSTRUCTIONS } from './prompt'
import { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'
import type { NewsCheckerInput, NewsReadingResult } from './types'

const BUDGET_MS = 60_000

/** The source pages again, not the list of claims, then the article. */
const checkerPrompt = ({
  sources,
  catalog,
  sentences,
}: z.output<typeof newsCheckerInputSchema>) =>
  [
    lineBlock('sources', [...sources, ...catalog.map((text) => `C ${text}`)]),
    lineBlock(
      'article',
      sentences.map((text, index) => `A${index + 1} ${text}`)
    ),
  ].join('\n')

/** Who must not check: each would repeat its own mistakes. */
export interface Authors {
  readerProvider: string
  writerProvider: string
  writerModel: string
}

/**
 * @returns The verdict, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await checkNewsArticle(input, {
 *   readerProvider: 'groq',
 *   writerProvider: 'gemini',
 *   writerModel: 'gemini-3.5-flash-lite',
 * })
 * ```
 */
export const checkNewsArticle = async (
  input: NewsCheckerInput,
  { readerProvider, writerProvider, writerModel }: Authors
): Promise<AiResult<NewsReadingResult>> => {
  // A writer behind a router could be any model: nobody can be told apart.
  if (!familyOf(writerModel)) {
    return { ok: false, error: new AiError('no-provider') }
  }
  const exclude = [
    ...TRAINING_PROVIDERS,
    readerProvider,
    writerProvider,
    ...relativesOf(writerModel),
  ]
  return runLines(
    {
      name: 'news-checker',
      instructions: NEWS_CHECKER_INSTRUCTIONS,
      inputSchema: newsCheckerInputSchema,
      outputSchema: newsCheckerOutputSchema,
      render: checkerPrompt,
      models: { exclude },
      timeoutMs: 40_000,
      maxOutputTokens: 700,
    },
    input,
    { budgetMs: BUDGET_MS }
  )
}
