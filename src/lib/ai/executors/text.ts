/**
 * The text executor.
 *
 * @module lib/ai/executors/text
 */
import { callText } from './text-call'
import { jsonInstructions, type TextTask } from './text-task'
import type { AiExecutor } from './types'

/** Lower than the usual, so the estimate errs high in any language. */
const BYTES_PER_TOKEN = 3

export const tokensOf = (text: string): number =>
  Math.ceil(Buffer.byteLength(text) / BYTES_PER_TOKEN)

export const textExecutor = <T>(): AiExecutor<TextTask<T>, T> => ({
  // The longer form of the request is counted, whatever the model takes.
  estimate: (task, { reasoningTokens = 0 }) => ({
    inputTokens: tokensOf(jsonInstructions(task) + task.prompt),
    outputTokens: task.maxOutputTokens + reasoningTokens,
  }),
  call: callText,
})
