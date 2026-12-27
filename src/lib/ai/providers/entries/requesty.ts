/**
 * @module lib/ai/providers/entries/requesty
 * @remarks Read on 2026-12-26. Limits are shared by the free models. The reset
 * hour is not published: UTC is assumed. One account only.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const requesty: ProviderDefinition = {
  id: 'requesty',
  baseUrl: 'https://router.requesty.ai/v1',
  keyEnv: 'AI_REQUESTY_API_KEY',
  terms: 'unclear',
  trainsOnInputs: 'unknown',
  source: 'https://docs.requesty.ai/features/free-models',
  limits: [
    { unit: 'requests', window: 'minute', max: 20 },
    { unit: 'requests', window: 'day', max: 200 },
  ],
  models: [
    {
      id: 'google/gemma-4-31b-it',
      modality: 'text',
      structuredOutput: 'prompt',
      // Live trial: a short article took 57 s, 1,792 tokens of it reasoning.
      reasoningTokens: 2048,
      minTimeMs: 60_000,
    },
  ],
}
