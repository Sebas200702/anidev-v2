/**
 * Reads the source pages of a story through one read-only tool and lists what
 * they say, each claim with its quote. Code checks the quotes afterwards.
 *
 * @module domains/ai/agents/news-reader/agent
 */
import { z } from 'zod'
import { defineAgent } from '@ai/agents/define-agent'
import {
  type CatalogEntry,
  lineBlock,
  pageLines,
  readSourceTool,
  type SourcePage,
} from '@ai/tools'
import { runLines } from '@ai/agents/news-writer/lines'
import {
  parseClaimLine,
  parseReading,
  type QuotedClaim,
  type Reading,
} from './claim-line'
import { PRIVATE_PROVIDERS, TRAINING_PROVIDERS } from './private-providers'
import { MAIN_CLAIM_INSTRUCTIONS, NEWS_READER_INSTRUCTIONS } from './prompt'

const BUDGET_MS = 90_000

const PRIVATE = { prefer: PRIVATE_PROVIDERS, exclude: TRAINING_PROVIDERS }
/** The headline, the lead and what follows it. */
const LEAD_PARAGRAPHS = 4

const reader = defineAgent({
  name: 'news-reader',
  instructions: NEWS_READER_INSTRUCTIONS,
  inputSchema: z.object({ sources: z.array(z.number().int()).min(1).max(2) }),
  outputSchema: z.array(z.string()).max(40),
  models: PRIVATE,
  tools: ['read_source'],
  limits: { maxSteps: 3, maxOutputTokens: 1000, timeoutMs: 45_000 },
})

export interface NewsReading extends Reading {
  /** The second reader has to be another one. */
  provider: string
}

/** @returns `null` when neither provider answers; never throws. */
export const readNewsSources = async (
  pages: readonly SourcePage[],
  entry: CatalogEntry | null
): Promise<NewsReading | null> => {
  const result = await reader.run(
    { sources: pages.map(({ number }) => number) },
    {
      budgetMs: BUDGET_MS,
      tools: [readSourceTool(pages, entry)],
    }
  )
  return result.ok
    ? { ...parseReading(result.output), provider: result.provider }
    : null
}

/** One short question more, for the main claim alone. */
export const readMainClaim = async (
  pages: readonly SourcePage[]
): Promise<{ claim: QuotedClaim | null; provider: string } | null> => {
  const lines = pages.flatMap((page) =>
    pageLines({
      ...page,
      paragraphs: page.paragraphs.slice(0, LEAD_PARAGRAPHS),
    })
  )
  const result = await runLines(
    {
      name: 'news-reader',
      instructions: MAIN_CLAIM_INSTRUCTIONS,
      inputSchema: z.object({ lines: z.array(z.string()) }),
      outputSchema: z.strictObject({ claim: z.string().max(600) }),
      render: (input) => lineBlock('sources', input.lines),
      models: PRIVATE,
      timeoutMs: 20_000,
      maxOutputTokens: 200,
    },
    { lines },
    { budgetMs: 30_000 }
  )
  return result.ok
    ? { claim: parseClaimLine(result.output.claim), provider: result.provider }
    : null
}
