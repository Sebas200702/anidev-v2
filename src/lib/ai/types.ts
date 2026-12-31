/**
 * Public types of the AI module.
 *
 * @module lib/ai/types
 */
import type { AiError } from './errors'

export type AiModality =
  'text' | 'image' | 'vision' | 'transcription' | 'speech' | 'embedding'

/** One free allocation, of a whole account or of one model. */
export interface QuotaLimit {
  /**
   * `requests`, `tokens`, a usage name (`images`, `characters`,
   * `audioSeconds`) or a provider unit with a model rate (`neurons`).
   */
  unit: string
  /** Fixed windows in the time zone of the provider. */
  window: 'minute' | 'hour' | 'day' | 'month'
  max: number
}

/** Amounts of one call by name. */
export type AiUsage = Record<string, number>

/** Which models an agent wants first (in order), or never: provider or ids. */
export interface ModelPreference {
  prefer?: string[]
  exclude?: string[]
}

/** One image, as bytes: a provider never fetches a URL of ours. */
export interface AiImage {
  bytes: Uint8Array
  /** `image/jpeg`, `image/png` or `image/webp`. */
  mediaType: string
}

/** A vision request in order; a string is text between images. */
export type AiImagePart = AiImage | string

/** A read-only lookup a model may ask for. */
export interface AiTool {
  name: string
  description: string
  /** JSON Schema of the input, as shown to the model. */
  inputSchema: Record<string, unknown>
  /**
   * Validates the input, runs and answers the text the model reads. Never
   * rejects.
   */
  call: (input: unknown, context?: { signal?: AbortSignal }) => Promise<string>
}

/** What bounds one run. */
export interface RunOptions {
  signal?: AbortSignal
  /** Total time shared by every attempt. */
  budgetMs?: number
}

/** Outcome of one provider call. */
export type AiAttemptStatus =
  | 'success'
  | 'invalid-output'
  | 'rate-limited'
  | 'server-error'
  | 'timeout'
  | 'auth-error'
  | 'bad-request'
  /** Refused for this model: no credit, gone, or request too large. */
  | 'rejected'
  | 'network-error'
  /** The caller aborted. */
  | 'aborted'

/** What is kept about a call; never prompts or outputs. */
export interface AiAttemptRecord {
  agent: string
  provider: string
  model: string
  modality: AiModality
  status: AiAttemptStatus
  usage: AiUsage
  latencyMs: number
  at: Date
}

/** Result of an agent run; failures are values, never thrown. */
export type AiResult<T> =
  | {
      ok: true
      output: T
      provider: string
      model: string
      /** Models tried, this one included. */
      attempts: number
      /** Requests sent by all of them: one with tools sends several. */
      requests: number
      usage: AiUsage
      latencyMs: number
    }
  | { ok: false; error: AiError }
