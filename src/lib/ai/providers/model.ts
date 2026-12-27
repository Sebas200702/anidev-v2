/**
 * Builds the SDK language model of an active model.
 *
 * @module lib/ai/providers/model
 */
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import type { ActiveModel } from './types'

export const createModel = (target: ActiveModel) =>
  createOpenAICompatible({
    name: target.provider,
    baseURL: target.baseUrl,
    apiKey: target.apiKey,
    supportsStructuredOutputs: target.structuredOutput === 'schema',
  })(target.model)
