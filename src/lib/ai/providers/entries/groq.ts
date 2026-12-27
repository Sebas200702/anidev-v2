/**
 * @module lib/ai/providers/entries/groq
 * @remarks Limits read on 2026-12-26; Groq sets them per model.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const groq: ProviderDefinition = {
  id: 'groq',
  baseUrl: 'https://api.groq.com/openai/v1',
  keyEnv: 'AI_GROQ_API_KEY',
  terms: 'production',
  trainsOnInputs: 'unknown',
  source: 'https://console.groq.com/docs/rate-limits',
  limits: [],
  models: [
    {
      id: 'openai/gpt-oss-120b',
      modality: 'text',
      structuredOutput: 'schema',
      limits: [
        { unit: 'requests', window: 'minute', max: 10 },
        { unit: 'requests', window: 'day', max: 100 },
        { unit: 'tokens', window: 'minute', max: 8_000 },
        { unit: 'tokens', window: 'day', max: 200_000 },
      ],
    },
  ],
}
