/**
 * A second reading of a news draft, by another provider and another model
 * family than its writer's.
 *
 * @module domains/ai/agents/news-checker/agent
 */
import type { AiResult } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { block, factBlock, runLines } from '@ai/agents/news-writer/lines'
import type { z } from 'zod'
import { familyOf, relativesOf } from './family'
import { NEWS_CHECKER_INSTRUCTIONS } from './prompt'
import { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'
import type { NewsCheckerInput, NewsReadingResult } from './types'

const BUDGET_MS = 30_000

/** The same lines the writer read, then the article. */
const checkerPrompt = ({
  facts,
  article,
}: z.output<typeof newsCheckerInputSchema>) => {
  const isCatalog = ({ id }: { id: string }) => id.startsWith('c')
  return [
    factBlock(
      facts.filter((f) => !isCatalog(f)),
      facts.filter(isCatalog)
    ),
    block('article', [
      `Headline: ${article.headline}`,
      `Standfirst: ${article.standfirst}`,
      ...article.paragraphs.map((text) => `Paragraph: ${text}`),
    ]),
  ].join('\n')
}

const ORDER = ['groq', 'cohere', 'gemini', 'requesty', 'cloudflare']

/**
 * @returns The verdict, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await checkNewsArticle(input, {
 *   writerProvider: 'gemini',
 *   writerModel: 'gemini-3.5-flash-lite',
 * })
 * ```
 */
export const checkNewsArticle = async (
  input: NewsCheckerInput,
  {
    writerProvider,
    writerModel,
  }: { writerProvider: string; writerModel: string }
): Promise<AiResult<NewsReadingResult>> => {
  // A writer behind a router could be any model: nobody can be told apart.
  if (!familyOf(writerModel)) {
    return { ok: false, error: new AiError('no-provider') }
  }
  const exclude = [writerProvider, ...relativesOf(writerModel)]
  return runLines(
    {
      name: 'news-checker',
      instructions: NEWS_CHECKER_INSTRUCTIONS,
      inputSchema: newsCheckerInputSchema,
      outputSchema: newsCheckerOutputSchema,
      render: checkerPrompt,
      models: { prefer: ORDER, exclude },
      timeoutMs: 20_000,
      maxOutputTokens: 3000,
    },
    input,
    { budgetMs: BUDGET_MS }
  )
}
