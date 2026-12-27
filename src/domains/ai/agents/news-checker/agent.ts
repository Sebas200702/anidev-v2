/**
 * A second reading of a news draft, by another provider than its writer's.
 *
 * @module domains/ai/agents/news-checker/agent
 */
import type { AiResult } from '@lib/ai'
import { defineAgent } from '@ai/agents/define-agent'
import { NEWS_CHECKER_INSTRUCTIONS } from './prompt'
import { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'
import type { NewsCheckerInput, NewsReadingResult } from './types'

const BUDGET_MS = 30_000

const ORDER = ['groq', 'cohere', 'gemini', 'requesty', 'cloudflare']

/**
 * @returns The verdict, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await checkNewsArticle(input, { writerProvider: 'gemini' })
 * ```
 */
export const checkNewsArticle = (
  input: NewsCheckerInput,
  { writerProvider }: { writerProvider: string }
): Promise<AiResult<NewsReadingResult>> =>
  defineAgent({
    name: 'news-checker',
    instructions: NEWS_CHECKER_INSTRUCTIONS,
    inputSchema: newsCheckerInputSchema,
    outputSchema: newsCheckerOutputSchema,
    external: ['facts', 'article'],
    models: { prefer: ORDER, exclude: [writerProvider] },
    limits: { timeoutMs: 20_000, maxOutputTokens: 3000 },
  }).run(input, { budgetMs: BUDGET_MS })
