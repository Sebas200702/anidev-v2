/**
 * Our own typed agents on top of the rotation.
 *
 * @module domains/ai/agents/define-agent/agent
 */
import {
  AiError,
  type AiResult,
  executorFor,
  type RunOptions,
  runJob,
} from '@lib/ai'
import { connectAiUsage } from '@ai/repositories/ai-usage'
import type { z } from 'zod'
import { promptOf } from './helpers'
import type { AgentDefinition } from './types'

const DEFAULT_MAX_OUTPUT_TOKENS = 1024

/**
 * @returns The agent; `run` sends the validated input as JSON and never
 *   throws. The first run connects the usage history, replacing the recorder.
 * @example
 * ```typescript
 * const titler = defineAgent({
 *   name: 'titler',
 *   instructions: 'Write a short Spanish headline.',
 *   inputSchema: z.object({ story: z.string() }),
 *   outputSchema: z.object({ title: z.string() }),
 * })
 * const result = await titler.run({ story })
 * const title = result.ok ? result.output.title : fallbackTitle
 * ```
 */
export const defineAgent = <I extends z.ZodType, O extends z.ZodType>({
  name,
  instructions,
  inputSchema,
  outputSchema,
  limits = {},
  modality = 'text',
  models,
}: AgentDefinition<I, O>) => ({
  name,
  run: async (
    input: z.input<I>,
    { signal, budgetMs }: RunOptions = {}
  ): Promise<AiResult<z.output<O>>> => {
    // Here, not at load: importing an agent must not reach the database.
    connectAiUsage()
    const prompt = await promptOf(inputSchema, input)
    if (prompt === undefined) {
      return { ok: false, error: new AiError('invalid-input') }
    }
    const job = {
      agent: name,
      modality,
      preference: models,
      signal,
      budgetMs,
      timeoutMs: limits.timeoutMs,
      minAttemptMs: limits.minAttemptMs,
      input: {
        instructions,
        prompt,
        schema: outputSchema as z.ZodType<z.output<O>>,
        maxOutputTokens: limits.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
      },
    }
    return runJob(job, executorFor<z.output<O>>(modality))
  },
})
