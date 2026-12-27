/**
 * Turns the checked facts of a story into an article draft.
 *
 * @module domains/ai/agents/news-writer/agent
 */
import type { AiResult, RunOptions } from '@lib/ai'
import type { z } from 'zod'
import { factBlock, runLines } from './lines'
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

/** `label: value` lines, no JSON. No outlet is named to the writer. */
export const writerPrompt = ({
  storyType,
  language,
  facts,
  catalog,
}: z.output<typeof newsWriterInputSchema>) =>
  `Story type: ${storyType}\nLanguage: ${language}\n${factBlock(facts, catalog)}`

const agent = {
  name: 'news-writer',
  instructions: NEWS_WRITER_INSTRUCTIONS,
  inputSchema: newsWriterInputSchema,
  outputSchema: newsArticleSchema,
  render: writerPrompt,
  models: { prefer: NEWS_WRITER_ORDER },
  // Cohere took 19 s and 3,700 tokens, hidden reasoning included.
  timeoutMs: 25_000,
  maxOutputTokens: 5000,
}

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
): Promise<AiResult<NewsArticle>> =>
  runLines(agent, input, { signal, budgetMs })
