/** One call of the module's own executor, recorded with what was seen. */
import { executorFor, type TextTask } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers/types'
import { type Seen, session } from './guard'
import { redact } from './redact'
import { record, refusalOf } from './state'

const summary = ({ body, ...seen }: Seen) => {
  if (typeof body === 'string') return { ...seen, text: body }
  const choice = body.choices?.[0]
  const error = body.error ?? body[0]?.error ?? body.errors ?? body.message
  return {
    ...seen,
    finishReason: choice?.finish_reason,
    content: choice?.message?.content?.slice(0, 2000),
    toolCalls: choice?.message?.tool_calls?.length,
    thoughtSignature: JSON.stringify(body).includes('thought_signature'),
    rawUsage: body.usage,
    servedModel: body.model,
    error: error && JSON.stringify(error).slice(0, 700),
  }
}

export const run = async <T>(
  phase: string,
  model: ActiveModel,
  task: TextTask<T>,
  timeoutMs: number
) => {
  const row = { phase, provider: model.provider, model: model.model }
  const refusal = refusalOf(model.provider)
  if (refusal) return record({ ...row, skipped: refusal })
  Object.assign(session, {
    provider: model.provider,
    baseUrl: model.baseUrl,
    seen: [],
  })
  const executor = executorFor<T>(model.modality)
  if (!executor || executor.accepts?.(task, model) === false) {
    return record({ ...row, skipped: 'executor does not accept' })
  }
  const startedAt = performance.now()
  let result: Record<string, unknown>
  try {
    const outcome = await executor.call(model, task, {
      timeoutMs,
      meter: { begin: async () => {}, end: () => {} },
    })
    result = {
      ok: outcome.ok,
      usage: outcome.usage,
      output: outcome.ok ? outcome.output : undefined,
    }
  } catch (error) {
    const { name, message } = error as Error
    result = { ok: false, thrown: name, message: redact(message).slice(0, 300) }
  }
  record({
    ...row,
    ...result,
    latencyMs: Math.round(performance.now() - startedAt),
    requests: session.seen.map(summary),
  })
}
