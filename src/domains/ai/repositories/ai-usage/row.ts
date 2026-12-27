/**
 * @module domains/ai/repositories/ai-usage/row
 */
import { PROVIDERS } from '@lib/ai/providers/entries'
import { costOf } from '@lib/ai/quota/cost'
import type { AiAttemptRecord } from '@lib/ai/types'
import type { aiCall } from '@db/schemas/ai-call'

/** Usage amounts that are a provider unit under their own name. */
const COUNTED = ['images', 'characters', 'audioSeconds']

const ratesOf = ({ provider, model }: AiAttemptRecord) =>
  PROVIDERS.find(({ id }) => id === provider)?.models.find(
    (item) => item.id === model && item.rates
  )?.rates

/** What the call cost in a unit that is not tokens. */
const chargeOf = (record: AiAttemptRecord) => {
  const none = { unit: null, amount: null }
  // Empty usage: the provider was never reached.
  if (Object.keys(record.usage).length === 0) return none
  const rates = ratesOf(record)
  const unit =
    Object.keys(rates ?? {})[0] ??
    COUNTED.find((name) => record.usage[name] !== undefined)
  return unit ? { unit, amount: costOf(unit, record.usage, rates) } : none
}

export const toAiCallRow = (
  record: AiAttemptRecord
): typeof aiCall.$inferInsert => ({
  agent: record.agent,
  provider: record.provider,
  model: record.model,
  modality: record.modality,
  status: record.status,
  inputTokens: record.usage.inputTokens ?? null,
  outputTokens: record.usage.outputTokens ?? null,
  ...chargeOf(record),
  latencyMs: Math.round(record.latencyMs),
  createdAt: record.at,
})
