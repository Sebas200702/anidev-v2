/**
 * Turns the checked facts of a story into an article draft.
 *
 * @module domains/ai/agents/news-writer/agent
 */
import type { AiResult, RunOptions } from '@lib/ai'
import { defineAgent } from '@ai/agents/define-agent'
import { NEWS_WRITER_INSTRUCTIONS } from './prompt'
import { newsArticleSchema, newsWriterInputSchema } from './schema'
import type { NewsArticle, NewsWriterInput } from './types'

/** Writing happens in the background: nobody waits on a page. */
const BUDGET_MS = 45_000

/**
 * Best Spanish first (live trial of 2026-12-26); Requesty took 57 s, so Groq
 * goes before it. Kilo is left out, which ranks it last.
 */
export const NEWS_WRITER_ORDER = [
  'gemini',
  'cohere',
  'groq',
  'requesty',
  'cloudflare',
  'openrouter',
  'zai',
  'nvidia',
  'ovhcloud',
]

const agent = defineAgent({
  name: 'news-writer',
  instructions: NEWS_WRITER_INSTRUCTIONS,
  inputSchema: newsWriterInputSchema,
  outputSchema: newsArticleSchema,
  external: ['facts', 'catalog', 'sources'],
  models: { prefer: NEWS_WRITER_ORDER },
  // Cohere took 19 s and 3,700 tokens, hidden reasoning included.
  limits: { timeoutMs: 25_000, maxOutputTokens: 5000 },
})

/**
 * @returns The draft, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await writeNewsArticle(input)
 * const warnings = result.ok ? checkNewsDraft(input, result.output) : []
 * ```
 */
export const writeNewsArticle = (
  input: NewsWriterInput,
  { signal, budgetMs = BUDGET_MS }: RunOptions = {}
): Promise<AiResult<NewsArticle>> => agent.run(input, { signal, budgetMs })
