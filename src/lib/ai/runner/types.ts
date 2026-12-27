/**
 * @module lib/ai/runner/types
 */
import type { AiModality, ModelPreference, RunOptions } from '@lib/ai/types'

export interface AiJob<I> extends RunOptions {
  /** Longest one attempt may take; 30 s by default. */
  timeoutMs?: number
  /** No attempt starts with less budget left; 3 s by default. */
  minAttemptMs?: number
  agent: string
  modality: AiModality
  input: I
  preference?: ModelPreference
}
