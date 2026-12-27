/**
 * @module lib/ai/providers/entries/nvidia
 * @remarks Read on 2026-12-26. No limit is published: the ones here are
 * assumptions. Text only: the trial terms ban personal data, so no visitor
 * image may reach it (S13).
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'

export const nvidia: ProviderDefinition = {
  id: 'nvidia',
  baseUrl: 'https://integrate.api.nvidia.com/v1',
  keyEnv: 'AI_NVIDIA_API_KEY',
  terms: 'evaluation',
  trainsOnInputs: 'unknown',
  source: 'https://docs.api.nvidia.com/nim/reference/openai-gpt-oss-120b-infer',
  // Assumption: not published.
  limits: [
    { unit: 'requests', window: 'minute', max: 10 },
    { unit: 'requests', window: 'day', max: 100 },
  ],
  models: [
    {
      id: 'qwen/qwen4-35b-a3b',
      modality: 'text',
      tools: true,
      structuredOutput: 'prompt',
      reasoningTokens: 2048,
    },
  ],
}
