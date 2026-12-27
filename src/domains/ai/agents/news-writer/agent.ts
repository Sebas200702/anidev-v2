/**
 * Turns the checked facts of a story into an article draft.
 *
 * @module domains/ai/agents/news-writer/agent
 */
import type { AiResult, RunOptions } from '@lib/ai'
import type { z } from 'zod'
import { PROVIDERS } from '@lib/ai/providers/entries'
import { factBlock, runLines } from './lines'
import { NEWS_WRITER_INSTRUCTIONS } from './prompt'
import { newsArticleSchema, newsWriterInputSchema } from './schema'
import type { NewsArticle, NewsWriterInput } from './types'

/** Writing happens in the background: nobody waits on a page. */
const BUDGET_MS = 45_000

/** Best Spanish of the live trial of 2026-12-26, and quick. */
const FIRST = 'gemini'

/**
 * Two writers, the second a quick one: each slow provider after them cost up
 * to 25 s and 7,000 reserved tokens, and the plain template needs no model.
 */
export const writersWith = (fallback: string) => ({
  prefer: [FIRST, fallback],
  exclude: PROVIDERS.map(({ id }) => id).filter(
    (id) => id !== FIRST && id !== fallback
  ),
})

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
  timeoutMs: 20_000,
  // An article takes about 500.
  maxOutputTokens: 1500,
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
  {
    signal,
    budgetMs = BUDGET_MS,
    fallback = 'groq',
  }: RunOptions & {
    /** Who writes when the first provider fails; nobody after it. */
    fallback?: string
  } = {}
): Promise<AiResult<NewsArticle>> =>
  runLines({ ...agent, models: writersWith(fallback) }, input, {
    signal,
    budgetMs,
  })
