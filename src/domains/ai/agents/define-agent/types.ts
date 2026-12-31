/**
 * @module domains/ai/agents/define-agent/types
 */
import type {
  AiImagePart,
  AiModality,
  AiTool,
  ModelPreference,
  RunOptions,
} from '@lib/ai'
import type { z } from 'zod'

/** What `run` takes after the input: images for vision agents only. */
export type RunArgs<M extends AiModality> = M extends 'vision'
  ? [options: RunOptions & { images: readonly AiImagePart[] }]
  : [options?: RunOptions & { images?: never; tools?: readonly AiTool[] }]

export interface AgentDefinition<
  I extends z.ZodType,
  O extends z.ZodType,
  M extends AiModality = 'text',
> {
  /** Shown in logs and usage records. */
  name: string
  /** System prompt. No user data: prompts leave our infrastructure (S10). */
  instructions: string
  inputSchema: I
  outputSchema: O
  /**
   * Input fields holding text from outside (an article, a page): each is sent
   * in a data block the model is told not to obey.
   */
  external?: readonly (keyof z.output<I> & string)[]
  /**
   * `text` (default) and `vision` have executors; the others answer
   * `unavailable`.
   */
  modality?: M
  /** Models to try first or never, e.g. ones that write poor Spanish. */
  models?: ModelPreference
  /**
   * Names of the tools the agent uses, `text` only. Each run passes exactly
   * these, defined by the domains that own the data.
   */
  tools?: readonly string[]
  limits?: {
    /** Model requests of one answer with tools; 4 by default, 8 at most. */
    maxSteps?: number
    maxOutputTokens?: number
    /** Longest one attempt may take; 30 s by default. */
    timeoutMs?: number
    /** No attempt starts with less budget left; 3 s by default. */
    minAttemptMs?: number
    /** Models tried for one answer; no bound by default. */
    maxAttempts?: number
    /**
     * Part of every day and month quota the agent may fill, the rest stays for
     * the other agents; 1 by default.
     */
    maxQuotaShare?: number
  }
}
