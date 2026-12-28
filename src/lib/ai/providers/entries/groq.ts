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
  // The services agreement bars training on inputs.
  trainsOnInputs: false,
  source: 'https://console.groq.com/docs/rate-limits',
  invalidOutputCodes: ['json_validate_failed'],
  // No error code is documented for it, only the status:
  // https://console.groq.com/docs/tool-use/local-tool-calling
  toolCall400IsInvalidOutput: true,
  // Live trial: 400 "property 'reasoning_content' is unsupported".
  dropsReasoningHistory: true,
  limits: [],
  models: [
    {
      id: 'openai/gpt-oss-120b',
      modality: 'text',
      // https://console.groq.com/docs/tool-use
      tools: true,
      structuredOutput: 'schema',
      // https://console.groq.com/docs/reasoning
      reasoningEffort: 'low',
      reasoningTokens: 1024,
      limits: [
        { unit: 'requests', window: 'minute', max: 10 },
        { unit: 'requests', window: 'day', max: 100 },
        { unit: 'tokens', window: 'minute', max: 8_000 },
        { unit: 'tokens', window: 'day', max: 200_000 },
      ],
    },
    {
      // Production model with a bucket of its own on the rate limits page;
      // read on 2026-12-28.
      // https://console.groq.com/docs/models
      id: 'openai/gpt-oss-20b',
      modality: 'text',
      // https://console.groq.com/docs/structured-outputs
      structuredOutput: 'schema',
      reasoningEffort: 'low',
      reasoningTokens: 1024,
      limits: [
        { unit: 'requests', window: 'minute', max: 10 },
        { unit: 'requests', window: 'day', max: 100 },
        { unit: 'tokens', window: 'minute', max: 8_000 },
        { unit: 'tokens', window: 'day', max: 200_000 },
      ],
    },
    {
      // https://console.groq.com/docs/vision
      id: 'qwen/qwen3.8-27b',
      modality: 'vision',
      structuredOutput: 'prompt',
      // 20 MB per request, base64 included.
      vision: { maxImages: 3, maxBytes: 14_000_000, tokensPerImage: 2048 },
      // Free plan table of the rate limits page.
      limits: [
        { unit: 'requests', window: 'minute', max: 10 },
        { unit: 'requests', window: 'day', max: 100 },
        { unit: 'tokens', window: 'minute', max: 8_000 },
        { unit: 'tokens', window: 'day', max: 200_000 },
      ],
    },
  ],
}
