/**
 * An agent that reads short labelled lines instead of JSON, to spend fewer
 * tokens. Otherwise it runs like `defineAgent`.
 *
 * @module domains/ai/agents/news-writer/lines
 */
import {
  AiError,
  type AiResult,
  cleanDeep,
  executorFor,
  type ModelPreference,
  runJob,
  type RunOptions,
  withDataRule,
} from '@lib/ai'
import { connectAiUsage } from '@ai/repositories/ai-usage'
import type { z } from 'zod'

interface Fact {
  id: string
  text: string
}

/** `<` is escaped, so the content cannot close the block or open one. */
export const block = (source: string, lines: string[]) =>
  `<data source="${source}">\n${lines.join('\n').replaceAll('<', '\\u003c')}\n</data>`

/** One line each; ids of catalog facts start with `c`. */
export const factBlock = (facts: Fact[], catalog: Fact[]) => {
  const line = ({ id, text }: Fact) => `${id} ${text.replace(/\s+/g, ' ')}`
  return block('facts', [
    'News facts:',
    ...facts.map(line),
    ...(catalog.length
      ? ['From our catalog (context, not news):', ...catalog.map(line)]
      : []),
  ])
}

export interface LineAgent<I extends z.ZodType, O extends z.ZodType> {
  name: string
  instructions: string
  inputSchema: I
  outputSchema: O
  render: (input: z.output<I>) => string
  models: ModelPreference
  timeoutMs: number
  maxOutputTokens: number
  /** Of every day and month limit of its providers. */
  maxQuotaShare?: number
  /** Answers without reasoning, in JSON mode where a provider has it. */
  isDirect?: boolean
}

/** `maxAttempts`: models tried before the run gives up. */
export type LineOptions = RunOptions & { maxAttempts?: number }

export const runLines = async <I extends z.ZodType, O extends z.ZodType>(
  agent: LineAgent<I, O>,
  input: z.input<I>,
  { signal, budgetMs, maxAttempts }: LineOptions
): Promise<AiResult<z.output<O>>> => {
  connectAiUsage()
  const parsed = agent.inputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: new AiError('invalid-input') }
  }
  return runJob(
    {
      agent: agent.name,
      modality: 'text',
      preference: agent.models,
      signal,
      budgetMs,
      maxAttempts,
      timeoutMs: agent.timeoutMs,
      maxQuotaShare: agent.maxQuotaShare,
      input: {
        instructions: withDataRule(agent.instructions),
        prompt: agent.render(cleanDeep(parsed.data) as z.output<I>),
        schema: agent.outputSchema as z.ZodType<z.output<O>>,
        maxOutputTokens: agent.maxOutputTokens,
        ...(agent.isDirect && { direct: true }),
      },
    },
    executorFor<z.output<O>>('text')
  )
}
