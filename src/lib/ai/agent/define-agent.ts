/**
 * Our own typed agents on top of the rotation.
 *
 * @module lib/ai/agent/define-agent
 */
import type { z } from 'zod'
import { AiError } from '@lib/ai/errors'
import { executorFor } from '@lib/ai/executors'
import { runJob } from '@lib/ai/runner'
import type {
  AiModality,
  AiResult,
  ModelPreference,
  RunOptions,
} from '@lib/ai/types'

const DEFAULT_MAX_OUTPUT_TOKENS = 1024

export interface AgentDefinition<I extends z.ZodType, O extends z.ZodType> {
  /** Shown in logs and usage records. */
  name: string
  /** System prompt. No user data: prompts leave our infrastructure (S10). */
  instructions: string
  inputSchema: I
  outputSchema: O
  /** Only `text` has an executor; the others answer `unavailable`. */
  modality?: AiModality
  /** Models to try first or never, e.g. ones that write poor Spanish. */
  models?: ModelPreference
  limits?: {
    maxOutputTokens?: number
    /** Longest one attempt may take; 30 s by default. */
    timeoutMs?: number
    /** No attempt starts with less budget left; 3 s by default. */
    minAttemptMs?: number
  }
}

/**
 * @returns The agent; `run` sends the validated input as JSON and never throws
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
    const parsed = await inputSchema.safeParseAsync(input)
    if (!parsed.success) {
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
        prompt: JSON.stringify(parsed.data),
        schema: outputSchema as z.ZodType<z.output<O>>,
        maxOutputTokens: limits.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
      },
    }
    return runJob(job, executorFor<z.output<O>>(modality))
  },
})
