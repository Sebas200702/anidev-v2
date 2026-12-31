/**
 * @module lib/ai/providers/entries/cohere
 * @remarks Read on 2026-12-26. Trial keys: 20 chat requests a minute and 1,000
 * API calls a month for the whole account. UTC months are assumed.
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const cohere: ProviderDefinition = {
  id: 'cohere',
  baseUrl: 'https://api.cohere.ai/compatibility/v1',
  keyEnv: 'AI_COHERE_API_KEY',
  terms: 'evaluation',
  trainsOnInputs: 'unknown',
  // Live trial: 400 "tool_choice is not supported for this model".
  noToolChoice: true,
  source: 'https://docs.cohere.com/docs/rate-limits',
  limits: [
    { unit: 'requests', window: 'minute', max: 20 },
    { unit: 'requests', window: 'month', max: 1000 },
  ],
  models: [
    {
      id: 'command-a-plus-05-2026',
      modality: 'text',
      // https://docs.cohere.com/docs/compatibility-api
      tools: true,
      // The compatibility API documents its own schema form.
      structuredOutput: 'prompt',
      // Live trials: 1,400 for two sentences, whatever thinking budget it is
      // given; a whole article spent 2,048 and answered nothing. Its quota
      // counts requests, so the room costs nothing.
      reasoningTokens: 8192,
      // https://docs.cohere.com/docs/compatibility-api
      // JSON mode only: this model answers 422 to reasoning_effort 'none'.
      direct: {
        response_format: { type: 'json_object' },
      },
    },
  ],
}
