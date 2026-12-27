/**
 * One SDK call for a text answer, with or without images.
 *
 * @module lib/ai/executors/text-call
 */
import { generateText, NoObjectGeneratedError, Output } from 'ai'
import type { z } from 'zod'
import { createModel } from '@lib/ai/providers/model'
import type { ActiveModel } from '@lib/ai/providers/types'
import { modelInput } from './model-input'
import { jsonInstructions, type TextTask } from './text-task'
import type { CallContext, CallOutcome } from './types'

const parseJsonText = (text: string): unknown => {
  const body = text.trim().replace(/^```(?:json)?|```$/g, '')
  try {
    return JSON.parse(body)
  } catch {
    return undefined
  }
}

/** A refine or transform that throws is output that does not match. */
const parseOutput = async <T>(schema: z.ZodType<T>, text: string) => {
  try {
    return await schema.safeParseAsync(parseJsonText(text))
  } catch {
    return { success: false as const }
  }
}

export const callText = async <T>(
  target: ActiveModel,
  task: TextTask<T>,
  { timeoutMs, signal }: CallContext
): Promise<CallOutcome<T>> => {
  const options = {
    model: createModel(target),
    ...modelInput(task),
    maxOutputTokens: task.maxOutputTokens + (target.reasoningTokens ?? 0),
    timeout: timeoutMs,
    abortSignal: signal,
    // A hidden retry would spend quota the ledger never saw.
    maxRetries: 0,
  }
  const providerOptions = {
    openaiCompatible: {
      // Strict mode rejects optional fields; Zod validates anyway.
      strictJsonSchema: false,
      ...(target.reasoningEffort && {
        reasoningEffort: target.reasoningEffort,
      }),
    },
  }
  try {
    if (target.structuredOutput === 'schema') {
      const result = await generateText({
        ...options,
        instructions: task.instructions,
        output: Output.object({ schema: task.schema }),
        providerOptions,
      })
      const { inputTokens, outputTokens } = result.usage
      const usage = { inputTokens, outputTokens }
      if (result.finishReason !== 'stop') return { ok: false, usage }
      return { ok: true, output: result.output as T, usage }
    }
    const result = await generateText({
      ...options,
      instructions: jsonInstructions(task),
      providerOptions,
    })
    const { inputTokens, outputTokens } = result.usage
    const usage = { inputTokens, outputTokens }
    if (result.finishReason === 'length') return { ok: false, usage }
    const parsed = await parseOutput(task.schema, result.text)
    return parsed.success
      ? { ok: true, output: parsed.data, usage }
      : { ok: false, usage }
  } catch (error) {
    if (!NoObjectGeneratedError.isInstance(error)) throw error
    const { inputTokens, outputTokens } = error.usage ?? {}
    return { ok: false, usage: { inputTokens, outputTokens } }
  }
}
