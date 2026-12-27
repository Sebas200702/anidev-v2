/**
 * A tool conversation with one model, from the first request to the answer.
 *
 * @module lib/ai/executors/tool-call
 * @remarks
 * Its history lives only here, so another model always starts over. The JSON
 * answer is asked for in the instructions: providers differ on mixing a
 * response schema with tools.
 */
import { generateText, isStepCount, wrapLanguageModel } from 'ai'
import { createModel } from '@lib/ai/providers/model'
import type { ActiveModel } from '@lib/ai/providers/types'
import { withDataRule } from '@lib/ai/sanitize'
import { withoutReasoning } from './history'
import { metered } from './metered'
import { parseOutput } from './parse-output'
import { providerOptionsOf } from './provider-options'
import { jsonInstructions, type TextTask } from './text-task'
import { toolSet } from './tool-set'
import type { CallContext, CallOutcome } from './types'

const DEFAULT_MAX_STEPS = 4
/** Tools of one step running at once: each may take a database connection. */
const TOOL_CONCURRENCY = 2

export const callWithTools = async <T>(
  target: ActiveModel,
  task: TextTask<T>,
  { timeoutMs, signal, meter }: CallContext
): Promise<CallOutcome<T>> => {
  const maxSteps = task.maxSteps ?? DEFAULT_MAX_STEPS
  const limit = AbortSignal.timeout(timeoutMs)
  const deadline = signal ? AbortSignal.any([signal, limit]) : limit
  const result = await generateText({
    model: wrapLanguageModel({
      model: createModel(target),
      // The history is rewritten before it is metered.
      middleware: [
        ...(target.dropsReasoningHistory ? [withoutReasoning] : []),
        metered(meter, deadline),
      ],
    }),
    instructions: withDataRule(jsonInstructions(task)),
    prompt: task.prompt,
    tools: toolSet(task.tools ?? [], maxSteps, deadline),
    toolCallConcurrency: TOOL_CONCURRENCY,
    stopWhen: isStepCount(maxSteps),
    // The last step has to answer.
    prepareStep: ({ stepNumber }) => {
      if (stepNumber !== maxSteps - 1) return undefined
      return target.noToolChoice ? { activeTools: [] } : { toolChoice: 'none' }
    },
    maxOutputTokens: task.maxOutputTokens + (target.reasoningTokens ?? 0),
    abortSignal: deadline,
    maxRetries: 0,
    providerOptions: providerOptionsOf(target),
  })
  // The meter holds the usage of each request.
  const usage = {}
  if (result.finishReason !== 'stop') return { ok: false, usage }
  const parsed = await parseOutput(task.schema, result.text)
  return parsed.success
    ? { ok: true, output: parsed.data, usage }
    : { ok: false, usage }
}
