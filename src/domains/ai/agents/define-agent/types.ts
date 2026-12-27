/**
 * @module domains/ai/agents/define-agent/types
 */
import type { AiModality, ModelPreference } from '@lib/ai'
import type { z } from 'zod'

export interface AgentDefinition<I extends z.ZodType, O extends z.ZodType> {
  /** Shown in logs and usage records. */
  name: string
  /** System prompt. No user data: prompts leave our infrastructure (S10). */
  instructions: string
  inputSchema: I
  outputSchema: O
  /** Only `text` has an executor; the others answer `unavailable`. */
  modality?: AiModality
  /** Models to try first or never, e.g. ones that write poor Spanish. */
  models?: ModelPreference
  limits?: {
    maxOutputTokens?: number
    /** Longest one attempt may take; 30 s by default. */
    timeoutMs?: number
    /** No attempt starts with less budget left; 3 s by default. */
    minAttemptMs?: number
  }
}
