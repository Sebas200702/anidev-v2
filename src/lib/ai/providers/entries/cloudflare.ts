/**
 * @module lib/ai/providers/entries/cloudflare
 * @remarks Limits read on 2026-12-26. Neurons are shared by every model of the
 * account and reset at 00:00 UTC.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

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
    {
      id: '@cf/google/gemma-4-26b-a4b-it',
      modality: 'text',
      // Function calling: the model page of the Workers AI docs.
      tools: true,
      structuredOutput: 'prompt',
      rates: { neurons: { inputTokens: 9091, outputTokens: 27_273 } },
      // Live trial: it reasons past 100 tokens on a one-line answer, and took
      // 13 s for 2,048.
      reasoningTokens: 2048,
      minTimeMs: 15_000,
    },
    // After Gemma, so no agent gets it first unless it asks for it by id.
    {
      id: '@cf/mistralai/mistral-small-3.1-24b-instruct',
      modality: 'text',
      tools: true,
      structuredOutput: 'prompt',
      // Pricing page, read on 2026-12-28. It does not reason.
      rates: { neurons: { inputTokens: 31_876, outputTokens: 50_488 } },
    },
    // Last, for the same reason.
    {
      id: '@cf/openai/gpt-oss-120b',
      modality: 'text',
      tools: true,
      // Pricing page, read on 2026-12-28.
      rates: { neurons: { inputTokens: 31_818, outputTokens: 68_182 } },
      structuredOutput: 'schema',
      reasoningEffort: 'low',
      reasoningTokens: 1024,
    },
    {
      id: '@cf/qwen/qwen3-30b-a3b-fp8',
      modality: 'text',
      structuredOutput: 'prompt',
      // Pricing page, read on 2026-12-28.
      rates: { neurons: { inputTokens: 4625, outputTokens: 30_475 } },
      // Assumption: it reasons before it answers; no live call yet.
      reasoningTokens: 2048,
      minTimeMs: 15_000,
    },
  ],
}
