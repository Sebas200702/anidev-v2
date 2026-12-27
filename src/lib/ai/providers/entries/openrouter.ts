/**
 * @module lib/ai/providers/entries/openrouter
 * @remarks Limits read on 2026-12-26, shared by the free models. One account
 * only: the terms ban several to get around limits.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const openrouter: ProviderDefinition = {
  id: 'openrouter',
  baseUrl: 'https://openrouter.ai/api/v1',
  keyEnv: 'AI_OPENROUTER_API_KEY',
  terms: 'unclear',
  trainsOnInputs: 'unknown',
  source: 'https://openrouter.ai/docs/api-reference/limits',
  limits: [
    { unit: 'requests', window: 'minute', max: 20 },
    { unit: 'requests', window: 'day', max: 50 },
  ],
  models: [
    {
      id: 'google/gemma-4-31b-it:free',
      modality: 'text',
      // The model page lists `tools` among the accepted fields.
      tools: true,
      structuredOutput: 'prompt',
    },
    {
      id: 'google/gemma-4-31b-it:free',
      modality: 'vision',
      structuredOutput: 'prompt',
      // Assumption: no image limit is published.
      vision: { maxImages: 5, maxBytes: 4_000_000, tokensPerImage: 2048 },
    },
  ],
}
