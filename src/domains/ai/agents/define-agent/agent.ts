/**
 * Our own typed agents on top of the rotation.
 *
 * @module domains/ai/agents/define-agent/agent
 */
import {
  AiError,
  type AiImagePart,
  type AiModality,
  type AiResult,
  executorFor,
  type RunOptions,
  runJob,
} from '@lib/ai'
import { connectAiUsage } from '@ai/repositories/ai-usage'
import type { z } from 'zod'
import { hasValidImages, promptOf } from './helpers'
import type { AgentDefinition, RunArgs } from './types'

const DEFAULT_MAX_OUTPUT_TOKENS = 1024

type Images = { images?: readonly AiImagePart[] }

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
 * // With `modality: 'vision'`, images go next to the input, as bytes:
 * await identifier.run({}, { images: [{ bytes, mediaType: 'image/jpeg' }] })
 * ```
 */
export const defineAgent = <
  I extends z.ZodType,
  O extends z.ZodType,
  const M extends AiModality = 'text',
>({
  name,
  instructions,
  inputSchema,
  outputSchema,
  limits = {},
  modality = 'text' as M,
  models,
}: AgentDefinition<I, O, M>) => ({
  name,
  run: async (
    input: z.input<I>,
    ...[options]: RunArgs<M>
  ): Promise<AiResult<z.output<O>>> => {
    const { signal, budgetMs, images }: RunOptions & Images = options ?? {}
    // Here, not at load: importing an agent must not reach the database.
    connectAiUsage()
    const prompt = await promptOf(inputSchema, input)
    if (prompt === undefined || !hasValidImages(modality, images)) {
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
      maxQuotaShare: limits.maxQuotaShare,
      input: {
        instructions,
        prompt,
        images,
        schema: outputSchema as z.ZodType<z.output<O>>,
        maxOutputTokens: limits.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
      },
    }
    return runJob(job, executorFor<z.output<O>>(modality))
  },
})
