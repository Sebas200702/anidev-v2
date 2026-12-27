/**
 * Charges every request of a tool conversation.
 *
 * @module lib/ai/executors/metered
 */
import type { LanguageModelMiddleware } from 'ai'
import { tokensOf } from './tokens'
import type { StepMeter } from './types'

export const metered = (
  meter: StepMeter | undefined,
  signal: AbortSignal
): LanguageModelMiddleware => ({
  specificationVersion: 'v4',
  wrapGenerate: async ({ doGenerate, params }) => {
    // No quota is reserved for a request past the deadline.
    signal.throwIfAborted()
    await meter?.begin({
      inputTokens: tokensOf(JSON.stringify([params.prompt, params.tools])),
      outputTokens: params.maxOutputTokens ?? 0,
    })
    const result = await doGenerate()
    meter?.end({
      inputTokens: result.usage.inputTokens.total,
      outputTokens: result.usage.outputTokens.total,
    })
    return result
  },
})
