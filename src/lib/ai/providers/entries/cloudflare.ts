/**
 * @module lib/ai/providers/entries/cloudflare
 * @remarks Limits read on 2026-12-26. Neurons are shared by every model of the
 * account and reset at 00:00 UTC.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

const gemma = {
  id: '@cf/google/gemma-4-26b-a4b-it',
  structuredOutput: 'prompt',
  rates: { neurons: { inputTokens: 9091, outputTokens: 27_273 } },
} as const

export const cloudflare: ProviderDefinition = {
  id: 'cloudflare',
  baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1',
  keyEnv: 'AI_CLOUDFLARE_API_TOKEN',
  accountEnv: 'AI_CLOUDFLARE_ACCOUNT_ID',
  terms: 'unclear',
  // https://developers.cloudflare.com/workers-ai/platform/data-usage/
  trainsOnInputs: false,
  source: 'https://developers.cloudflare.com/workers-ai/platform/pricing/',
  limits: [{ unit: 'neurons', window: 'day', max: 10_000 }],
  models: [
    // Function calling: the model page of the Workers AI docs.
    { ...gemma, modality: 'text', tools: true },
    {
      ...gemma,
      modality: 'vision',
      // Assumption: the model page says only that vision is supported.
      vision: { maxImages: 5, maxBytes: 4_000_000, tokensPerImage: 2048 },
    },
  ],
}
