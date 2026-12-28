/**
 * Lists what the source pages of a story say, each claim with its quote.
 * Code checks the quotes afterwards.
 *
 * @module domains/ai/agents/news-reader/agent
 */
import { z } from 'zod'
import { PROVIDERS } from '@lib/ai/providers/entries'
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
import { patiently } from './patient'
import { READER_PROVIDER } from './private-providers'
import { MAIN_CLAIM_INSTRUCTIONS, NEWS_READER_INSTRUCTIONS } from './prompt'

const BUDGET_MS = 45_000

/** Nobody else, so page text stays with a provider that never trains on it. */
const MODELS = {
  prefer: [READER_PROVIDER],
  exclude: PROVIDERS.map(({ id }) => id).filter((id) => id !== READER_PROVIDER),
}
/** The headline, the lead and what follows it. */
const LEAD_PARAGRAPHS = 4

export interface NewsReading extends Reading {
  /** The second reader has to be another one. */
  provider: string
}

/**
 * The text comes out of the read-only tool, cleaned and marked as data, and we
 * call it: a model that asks for it spends one more request on every page.
 *
 * @returns `null` when the provider does not answer; never throws
 */
export const readNewsSources = async (
  pages: readonly SourcePage[],
  entry: CatalogEntry | null
): Promise<NewsReading | null> => {
  const sources = pages.map(({ number }) => number)
  const shown = await readSourceTool(pages, entry).call({ sources })
  // Refused by the tool, too long for one: nothing to ask about.
  if (!shown.startsWith('<data id=')) return null
  const result = await patiently(READER_PROVIDER, () =>
    runLines(
      {
        name: 'news-reader',
        instructions: NEWS_READER_INSTRUCTIONS,
        inputSchema: z.object({}),
        outputSchema: z.strictObject({ claims: z.array(z.string()).max(40) }),
        render: () => shown,
        models: MODELS,
        timeoutMs: 45_000,
        maxOutputTokens: 1000,
      },
      {},
      { budgetMs: BUDGET_MS }
    )
  )
  return result.ok
    ? { ...parseReading(result.output.claims), provider: result.provider }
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
  const result = await patiently(READER_PROVIDER, () =>
    runLines(
      {
        name: 'news-reader',
        instructions: MAIN_CLAIM_INSTRUCTIONS,
        inputSchema: z.object({ lines: z.array(z.string()) }),
        outputSchema: z.strictObject({ claim: z.string().max(600) }),
        render: (input) => lineBlock('sources', input.lines),
        models: MODELS,
        timeoutMs: 20_000,
        maxOutputTokens: 200,
      },
      { lines },
      { budgetMs: 30_000 }
    )
  )
  return result.ok
    ? { claim: parseClaimLine(result.output.claim), provider: result.provider }
    : null
}
