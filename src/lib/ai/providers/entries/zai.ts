/**
 * @module lib/ai/providers/entries/zai
 * @remarks Read on 2026-12-26: both Flash models are priced free. The pricing
 * page writes their names in capitals; the lowercase ids are an assumption, as
 * are the request limits.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const zai: ProviderDefinition = {
  id: 'zai',
  baseUrl: 'https://api.z.ai/api/paas/v4',
  keyEnv: 'AI_ZAI_API_KEY',
  terms: 'unclear',
  trainsOnInputs: 'unknown',
  source: 'https://docs.z.ai/guides/overview/pricing',
  // Assumption: not published.
  limits: [
    { unit: 'requests', window: 'minute', max: 5 },
    { unit: 'requests', window: 'day', max: 100 },
  ],
  models: [
    {
      id: 'glm-4.7-flash',
      modality: 'text',
      structuredOutput: 'prompt',
      // Live trial: 1,496 on a short article.
      reasoningTokens: 2048,
      // https://docs.z.ai/api-reference/llm/chat-completion
      direct: {
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
      },
    },
  ],
}
