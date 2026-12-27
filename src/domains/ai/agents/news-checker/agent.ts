/**
 * A second reading of a news draft, by another provider and another model
 * family than its writer's.
 *
 * @module domains/ai/agents/news-checker/agent
 */
import type { AiResult } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { defineAgent } from '@ai/agents/define-agent'
import { familyOf, relativesOf } from './family'
import { NEWS_CHECKER_INSTRUCTIONS } from './prompt'
import { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'
import type { NewsCheckerInput, NewsReadingResult } from './types'

const BUDGET_MS = 30_000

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
  return defineAgent({
    name: 'news-checker',
    instructions: NEWS_CHECKER_INSTRUCTIONS,
    inputSchema: newsCheckerInputSchema,
    outputSchema: newsCheckerOutputSchema,
    external: ['facts', 'article'],
    models: { prefer: ORDER, exclude },
    limits: { timeoutMs: 20_000, maxOutputTokens: 3000 },
  }).run(input, { budgetMs: BUDGET_MS })
}
