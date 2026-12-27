/**
 * The text executor.
 *
 * @module lib/ai/executors/text
 */
import { callText } from './text-call'
import { jsonSchemaText, type TextTask } from './text-task'
import type { AiExecutor } from './types'

/** Lower than the usual four, so the estimate errs high. */
const CHARS_PER_TOKEN = 3

export const textExecutor = <T>(): AiExecutor<TextTask<T>, T> => ({
  estimate: (task) => {
    const chars =
      task.instructions.length +
      task.prompt.length +
      jsonSchemaText(task.schema).length
    return {
      inputTokens: Math.ceil(chars / CHARS_PER_TOKEN),
      outputTokens: task.maxOutputTokens,
    }
  },
  call: callText,
})
