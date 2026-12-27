/**
 * @module lib/ai/providers/entries/gemini
 * @remarks Read on 2026-12-26. The free limits are shown only in the account
 * dashboard: the request limits here are assumptions. Free inputs are used to
 * improve Google products.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

const flashLite = {
  id: 'gemini-3.5-flash-lite',
  structuredOutput: 'schema',
  reasoningEffort: 'low',
  reasoningTokens: 1024,
} as const

export const gemini: ProviderDefinition = {
  id: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
  keyEnv: 'AI_GEMINI_API_KEY',
  // Daily quotas reset at midnight Pacific.
  timeZone: 'America/Los_Angeles',
  terms: 'unclear',
  trainsOnInputs: true,
  source: 'https://aistudio.google.com/docs/rate-limits',
  // Assumption: conservative, the real ones are per project.
  limits: [
    { unit: 'requests', window: 'minute', max: 10 },
    { unit: 'requests', window: 'day', max: 100 },
  ],
  models: [
    // https://aistudio.google.com/docs/openai
    { ...flashLite, modality: 'text', tools: true },
    {
      ...flashLite,
      modality: 'vision',
      // https://aistudio.google.com/docs/image-understanding : 20 MB per
      // request inline; 258 tokens per 768 px tile.
      vision: {
        maxImages: 3600,
        maxBytes: 14_000_000,
        tokensPerImage: 1100,
      },
    },
  ],
}
