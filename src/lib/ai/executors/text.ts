/**
 * The text executor.
 *
 * @module lib/ai/executors/text
 */
import { callText } from './text-call'
import { jsonInstructions, type TextTask } from './text-task'
import { tokensOf } from './tokens'
import { callWithTools } from './tool-call'
import type { AiExecutor } from './types'

const toolsText = (tools: TextTask<unknown>['tools']): string =>
  tools ? JSON.stringify(tools) : ''

export const textExecutor = <T>(): AiExecutor<TextTask<T>, T> => ({
  accepts: (task, { tools, maxPromptChars }) => {
    if (task.tools && tools !== true) return false
    if (maxPromptChars === undefined) return true
    const sent = jsonInstructions(task) + task.prompt + toolsText(task.tools)
    return sent.length <= maxPromptChars
  },
  // The longer form of the request is counted, whatever the model takes.
  estimate: (task, { reasoningTokens = 0 }) => ({
    inputTokens: tokensOf(
      jsonInstructions(task) + task.prompt + toolsText(task.tools)
    ),
    outputTokens: task.maxOutputTokens + reasoningTokens,
  }),
  call: (model, task, context) =>
    task.tools
      ? callWithTools(model, task, context)
      : callText(model, task, context),
})
