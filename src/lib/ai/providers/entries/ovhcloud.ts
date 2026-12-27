/**
 * @module lib/ai/providers/entries/ovhcloud
 * @remarks Read on 2026-12-26. No key: off until `AI_KEYLESS_PROVIDERS` names
 * it. Anonymous calls: 2 a minute per IP and model; the daily limit is an
 * assumption.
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
      id: 'gpt-oss-120b',
      modality: 'text',
      structuredOutput: 'schema',
      limits,
    },
    {
      // https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/
      id: 'Qwen3.8-27B',
      modality: 'vision',
      structuredOutput: 'schema',
      reasoningTokens: 1024,
      limits,
      // Assumption: no image limit is published.
      vision: { maxImages: 5, maxBytes: 4_000_000, tokensPerImage: 2048 },
    },
  ],
}
