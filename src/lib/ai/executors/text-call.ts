/**
 * One SDK call for a text answer, with or without images.
 *
 * @module lib/ai/executors/text-call
 */
import { generateText, NoObjectGeneratedError, Output } from 'ai'
import { createModel } from '@lib/ai/providers/model'
import type { ActiveModel } from '@lib/ai/providers/types'
import { modelInput } from './model-input'
import { parseOutput } from './parse-output'
import { providerOptionsOf } from './provider-options'
import { jsonInstructions, type TextTask } from './text-task'
import type { CallContext, CallOutcome } from './types'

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
  // The adapter copies the keys of the provider's own options into the body.
  const providerOptions = {
    ...providerOptionsOf(target),
    ...(task.direct && target.direct && { [target.provider]: target.direct }),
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
