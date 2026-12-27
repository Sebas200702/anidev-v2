/**
 * @module lib/ai/executors/provider-options
 */
import type { ActiveModel } from '@lib/ai/providers/types'

export const providerOptionsOf = ({ reasoningEffort }: ActiveModel) => ({
  openaiCompatible: {
    // Strict mode rejects optional fields; Zod validates anyway.
    strictJsonSchema: false,
    ...(reasoningEffort && { reasoningEffort }),
  },
})
