/**
 * The researcher: it chooses among the catalog tools and returns what the
 * author may use as background. It never gets the text of a page, so a
 * provider that trains on inputs may serve it.
 *
 * @module domains/ai/agents/news-researcher/agent
 */
import type { AiResult, AiTool, RunOptions } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { defineAgent } from '@ai/agents/define-agent'
import { hasDeclaredTools } from '@ai/agents/define-agent/helpers'
import { numbered } from './lines'
import { NEWS_RESEARCHER_INSTRUCTIONS } from './prompt'
import { researchInputSchema, researchOutputSchema } from './schema'
import type { Dossier, ResearchInput } from './types'

export const NEWS_RESEARCHER_TOOLS = [
  'find_subject',
  'work_dossier',
  'person_dossier',
  'check_facts',
  'search_catalog',
] as const

/** A call or two, and the answer. */
const STEPS = 4
const MAX_FACTS = 12
const BUDGET_MS = 60_000
/** Code has its own dossier: a second model is enough of a second chance. */
const ATTEMPTS = 2

const MODELS = {
  prefer: [
    'gemini-3.5-flash-lite',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
    '@cf/google/gemma-4-26b-a4b-it',
    'google/gemma-4-31b-it:free',
  ],
  // Its 8,000 tokens a minute are the author's.
  exclude: ['openai/gpt-oss-120b', '@cf/openai/gpt-oss-120b'],
}

/**
 * @param tools - Exactly `NEWS_RESEARCHER_TOOLS`
 * @returns The dossier, or why there is none; never throws
 * @example
 * ```typescript
 * const found = await researchNews(input, { tools })
 * const dossier = found.ok ? found.output : ownDossier
 * ```
 */
export const researchNews = async (
  input: ResearchInput,
  {
    tools = [],
    signal,
    budgetMs = BUDGET_MS,
  }: RunOptions & { tools?: readonly AiTool[] } = {}
): Promise<AiResult<Dossier>> => {
  if (!hasDeclaredTools('text', NEWS_RESEARCHER_TOOLS, tools)) {
    return { ok: false, error: new AiError('invalid-input') }
  }
  const run = numbered(tools)
  const researcher = defineAgent({
    name: 'news-researcher',
    instructions: NEWS_RESEARCHER_INSTRUCTIONS,
    inputSchema: researchInputSchema,
    outputSchema: researchOutputSchema,
    tools: [...NEWS_RESEARCHER_TOOLS],
    external: ['title', 'facts'],
    models: MODELS,
    limits: {
      maxSteps: STEPS,
      maxAttempts: ATTEMPTS,
      maxOutputTokens: 300,
      timeoutMs: 45_000,
    },
  })
  const result = await researcher.run(input, {
    tools: run.tools,
    signal,
    budgetMs,
  })
  if (!result.ok) return result
  const { subject, facts } = result.output
  const known = input.subject
  const chosen = run.lines[(subject ?? 0) - 1]?.subject
  // A dossier line of an entry that the lookup was sure of stays sure.
  const sure = run.lines.find(
    ({ subject: s }) =>
      s?.match === 'sure' && s.type === chosen?.type && s.id === chosen.id
  )
  const picked = sure?.subject ?? chosen
  return {
    ...result,
    output: {
      // What code is sure of stays.
      subject:
        known?.match === 'sure'
          ? { type: known.type, id: known.id, match: known.match }
          : (picked ?? null),
      facts: [...new Set(facts)]
        .flatMap((ref) => run.lines[ref - 1] ?? [])
        .slice(0, MAX_FACTS)
        .map(({ entry, text }) => ({ entry, text })),
    },
  }
}
