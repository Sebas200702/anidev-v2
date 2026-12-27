/**
 * @module lib/ai/providers/entries/zai
 * @remarks Read on 2026-12-26: both Flash models are priced free. The pricing
 * page writes their names in capitals; the lowercase ids are an assumption, as
 * are the request limits and the vision image count.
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
    { id: 'glm-4.7-flash', modality: 'text', structuredOutput: 'prompt' },
    {
      id: 'glm-4.6v-flash',
      modality: 'vision',
      structuredOutput: 'prompt',
      // The API reference caps an image at 5 MB, jpg or png.
      vision: {
        maxImages: 5,
        maxBytes: 5_000_000,
        tokensPerImage: 2048,
        mediaTypes: ['image/jpeg', 'image/png'],
      },
    },
  ],
}
