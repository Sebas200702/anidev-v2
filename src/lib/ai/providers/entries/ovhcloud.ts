/**
 * @module lib/ai/providers/entries/ovhcloud
 * @remarks Read on 2026-12-26. No key: off until `AI_KEYLESS_PROVIDERS` names
 * it. Anonymous calls: 2 a minute per IP and model; the daily limit is an
 * assumption. `gpt-oss-120b` is left out: the live trial found 1 anonymous
 * call a year.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'
import type { QuotaLimit } from '@lib/ai/types'

const limits: readonly QuotaLimit[] = [
  { unit: 'requests', window: 'minute', max: 2 },
  { unit: 'requests', window: 'day', max: 200 },
]

export const ovhcloud: ProviderDefinition = {
  id: 'ovhcloud',
  baseUrl: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
  terms: 'unclear',
  trainsOnInputs: 'unknown',
  source:
    'https://docs.ovhcloud.com/en/guides/public-cloud/ai-machine-learning/ai-endpoints-capabilities',
  limits: [],
  models: [
    {
      // https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/
      id: 'Qwen3.8-27B',
      modality: 'text',
      structuredOutput: 'schema',
      reasoningTokens: 1024,
      // Live trial: "max size allowed for unauthenticated users is 1000
      // characters".
      maxPromptChars: 1000,
      limits,
    },
  ],
}
