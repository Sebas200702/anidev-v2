/**
 * @module lib/ai/providers/entries/kilo
 * @remarks Read on 2026-12-26. Free models share one allowance of unpublished
 * size: the limits here are assumptions. Some free models require data
 * collection.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const kilo: ProviderDefinition = {
  id: 'kilo',
  baseUrl: 'https://ai-gateway.kilo.ai/api/v1',
  keyEnv: 'AI_KILO_API_KEY',
  terms: 'unclear',
  trainsOnInputs: true,
  source: 'https://kilo.ai/docs/gateway/usage-and-billing',
  // Assumption: not published.
  limits: [
    { unit: 'requests', window: 'minute', max: 5 },
    { unit: 'requests', window: 'day', max: 100 },
  ],
  models: [
    // https://kilo.ai/docs/gateway/models-and-providers
    {
      id: 'kilo-auto/free',
      modality: 'text',
      structuredOutput: 'prompt',
      // Live trial: 2,048 were all spent reasoning.
      reasoningTokens: 4096,
    },
  ],
}
