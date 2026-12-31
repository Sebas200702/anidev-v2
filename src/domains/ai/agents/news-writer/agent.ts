/**
 * Turns the checked facts of a story into an article draft.
 *
 * @module domains/ai/agents/news-writer/agent
 */
import type { AiResult, RunOptions } from '@lib/ai'
import type { z } from 'zod'
import { factBlock, runLines } from './lines'
import { plainAnswer } from './plain-typography'
import { NEWS_WRITER_INSTRUCTIONS } from './prompt'
import { newsArticleSchema, newsWriterInputSchema } from './schema'
import type { NewsArticle, NewsWriterInput } from './types'

/** Writing happens in the background: nobody waits on a page. */
const BUDGET_MS = 60_000

/**
 * No page text is sent here, so any provider may write. The best Spanish of the
 * trial of 2026-12-26 first, then the quick ones; a failed one rotates.
 */
export const WRITERS = {
  prefer: [
    'gemini',
    'openai/gpt-oss-120b',
    '@cf/openai/gpt-oss-120b',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
  ],
  // They write no article, from pages or from facts.
  exclude: ['openai/gpt-oss-20b', '@cf/google/gemma-4-26b-a4b-it'],
}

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
  // A slower model has no turn: the plain template needs none.
  timeoutMs: 30_000,
  // 400 words with their fact ids take about 900.
  maxOutputTokens: 2000,
}

/**
 * @returns The draft, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await writeNewsArticle(input)
 * const warnings = result.ok ? checkNewsDraft(input, result.output) : []
 * ```
 */
export const writeNewsArticle = async (
  input: NewsWriterInput,
  { signal, budgetMs = BUDGET_MS }: RunOptions = {}
): Promise<AiResult<NewsArticle>> =>
  plainAnswer(
    await runLines({ ...agent, models: WRITERS }, input, { signal, budgetMs })
  )
