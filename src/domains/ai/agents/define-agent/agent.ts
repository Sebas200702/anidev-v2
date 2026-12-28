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
  type AiTool,
  executorFor,
  type RunOptions,
  runJob,
  withDataRule,
} from '@lib/ai'
import { connectAiUsage } from '@ai/repositories/ai-usage'
import type { z } from 'zod'
import { hasDeclaredTools, hasValidImages, promptOf } from './helpers'
import { rememberTimeouts } from './remember-timeouts'
import type { AgentDefinition, RunArgs } from './types'

const DEFAULT_MAX_OUTPUT_TOKENS = 1024
const DEFAULT_MAX_STEPS = 4
const MAX_STEPS = 8

type Extras = {
  images?: readonly AiImagePart[]
  tools?: readonly AiTool[]
}

/** One step to call a tool and one to answer, at least. */
const stepsOf = (asked = DEFAULT_MAX_STEPS) =>
  Math.min(MAX_STEPS, Math.max(2, asked))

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
  tools: declared,
  external,
}: AgentDefinition<I, O, M>) => ({
  name,
  run: async (
    input: z.input<I>,
    ...[options]: RunArgs<M>
  ): Promise<AiResult<z.output<O>>> => {
    const { signal, budgetMs, images, tools }: RunOptions & Extras =
      options ?? {}
    // Here, not at load: importing an agent must not reach the database.
    connectAiUsage()
    const prompt = await promptOf(inputSchema, input, external)
    const isValid =
      hasValidImages(modality, images) &&
      hasDeclaredTools(modality, declared, tools)
    if (prompt === undefined || !isValid) {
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
      maxAttempts: limits.maxAttempts,
      input: {
        instructions: external?.length
          ? withDataRule(instructions)
          : instructions,
        prompt,
        images,
        ...(tools?.length && {
          tools: rememberTimeouts(tools),
          maxSteps: stepsOf(limits.maxSteps),
        }),
        schema: outputSchema as z.ZodType<z.output<O>>,
        maxOutputTokens: limits.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
      },
    }
    return runJob(job, executorFor<z.output<O>>(modality))
  },
})
