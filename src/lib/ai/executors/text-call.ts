/**
 * One SDK text call.
 *
 * @module lib/ai/executors/text-call
 */
import { generateText, NoObjectGeneratedError, Output } from 'ai'
import { createModel } from '@lib/ai/providers/model'
import type { ActiveModel } from '@lib/ai/providers/types'
import { jsonSchemaText, type TextTask } from './text-task'
import type { CallContext, CallOutcome } from './types'

const parseJsonText = (text: string): unknown => {
  const body = text.trim().replace(/^```(?:json)?|```$/g, '')
  try {
    return JSON.parse(body)
  } catch {
    return undefined
  }
}

export const callText = async <T>(
  target: ActiveModel,
  task: TextTask<T>,
  { timeoutMs, signal }: CallContext
): Promise<CallOutcome<T>> => {
  const options = {
    model: createModel(target),
    prompt: task.prompt,
    maxOutputTokens: task.maxOutputTokens,
    timeout: timeoutMs,
    abortSignal: signal,
    // A hidden retry would spend quota the ledger never saw.
    maxRetries: 0,
  }
  try {
    if (target.structuredOutput === 'schema') {
      const result = await generateText({
        ...options,
        instructions: task.instructions,
        output: Output.object({ schema: task.schema }),
        // Strict mode rejects optional fields; Zod validates anyway.
        providerOptions: { openaiCompatible: { strictJsonSchema: false } },
      })
      const { inputTokens, outputTokens } = result.usage
      const usage = { inputTokens, outputTokens }
      if (result.finishReason !== 'stop') return { ok: false, usage }
      return { ok: true, output: result.output as T, usage }
    }
    const result = await generateText({
      ...options,
      instructions: `${task.instructions}\n\nReply with only one JSON value, no prose, matching this JSON Schema:\n${jsonSchemaText(task.schema)}`,
    })
    const { inputTokens, outputTokens } = result.usage
    const usage = { inputTokens, outputTokens }
    const parsed = await task.schema.safeParseAsync(parseJsonText(result.text))
    return parsed.success
      ? { ok: true, output: parsed.data, usage }
      : { ok: false, usage }
  } catch (error) {
    if (!NoObjectGeneratedError.isInstance(error)) throw error
    const { inputTokens, outputTokens } = error.usage ?? {}
    return { ok: false, usage: { inputTokens, outputTokens } }
  }
}
