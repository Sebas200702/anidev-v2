/**
 * @module lib/ai/providers/entries/sambanova
 * @remarks Read on 2026-12-26: free tier limits per model. The reset hour is
 * not published: UTC is assumed. Preview models, for evaluation.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'
import type { QuotaLimit } from '@lib/ai/types'

const limits: readonly QuotaLimit[] = [
  { unit: 'requests', window: 'minute', max: 20 },
  { unit: 'requests', window: 'day', max: 20 },
  { unit: 'tokens', window: 'day', max: 200_000 },
]

const gemma = {
  id: 'gemma-4-31B-it',
  structuredOutput: 'prompt',
  limits,
} as const

export const sambanova: ProviderDefinition = {
  id: 'sambanova',
  baseUrl: 'https://api.sambanova.ai/v1',
  keyEnv: 'AI_SAMBANOVA_API_KEY',
  terms: 'evaluation',
  trainsOnInputs: 'unknown',
  source: 'https://docs.sambanova.ai/docs/en/models/rate-limits',
  limits: [],
  models: [
    {
      id: 'gpt-oss-120b',
      modality: 'text',
      structuredOutput: 'prompt',
      limits,
    },
    { ...gemma, modality: 'text' },
    {
      ...gemma,
      modality: 'vision',
      // Assumption: no image limit is published.
      vision: { maxImages: 5, maxBytes: 4_000_000, tokensPerImage: 2048 },
    },
  ],
}
