/**
 * @module lib/ai/providers/types
 */
import type { AiModality, QuotaLimit } from '@lib/ai/types'

/** Per provider unit, how much of it a million of each usage amount costs. */
export type UnitRates = Record<string, Record<string, number>>

/** What a vision model accepts in one request. */
export interface VisionSupport {
  maxImages: number
  /** Raw bytes of all images together. */
  maxBytes: number
  /** Reserved per image before the call. */
  tokensPerImage: number
  /** Any accepted image type when absent. */
  mediaTypes?: readonly string[]
}

export type DirectBody = Readonly<Record<string, string | { type: string }>>

export interface ModelDefinition {
  id: string
  modality: AiModality
  /**
   * `schema`: the API takes a JSON schema. `prompt`: JSON is asked for in the
   * instructions. Both are validated with Zod.
   */
  structuredOutput: 'schema' | 'prompt'
  /** Limits of this model alone. */
  limits?: readonly QuotaLimit[]
  rates?: UnitRates
  /** The model can call tools; only then it serves agents that have them. */
  tools?: boolean
  /** Longest request the API takes, instructions and schema included. */
  maxPromptChars?: number
  /** Time the model needs: an attempt with less never chooses it. */
  minTimeMs?: number
  /** Required for `vision` models. */
  vision?: VisionSupport
  /** Output tokens allowed on top of the agent limit for hidden reasoning. */
  reasoningTokens?: number
  /** Sent where the provider supports `reasoning_effort`. */
  reasoningEffort?: 'low' | 'medium' | 'high'
  /**
   * Request body of a job that asks for a direct answer: reasoning off and
   * JSON mode, in the words of the provider.
   */
  direct?: DirectBody
}

export interface ProviderDefinition {
  id: string
  /** OpenAI-compatible base URL; `{account}` is replaced by `accountEnv`. */
  baseUrl: string
  /**
   * Name of the env variable with the API key. Without it the API takes none,
   * and `AI_KEYLESS_PROVIDERS` must name the provider.
   */
  keyEnv?: string
  accountEnv?: string
  /** IANA zone where the windows reset; UTC by default. */
  timeZone?: string
  terms: 'production' | 'evaluation' | 'unclear'
  trainsOnInputs: boolean | 'unknown'
  /** Page the limits were read from. */
  source: string
  /** Error codes of a 400 that means the output missed the schema. */
  invalidOutputCodes?: readonly string[]
  /**
   * A 400 on a request with tools is invalid output: the API answers a
   * malformed tool call of the model that way.
   */
  toolCall400IsInvalidOutput?: boolean
  /** The API refuses reasoning parts in the history of a conversation. */
  dropsReasoningHistory?: boolean
  /**
   * The API refuses `tool_choice`: the last step of a tool conversation is
   * sent no tools instead.
   */
  noToolChoice?: boolean
  /** Limits shared by every model of the account. */
  limits: readonly QuotaLimit[]
  models: readonly ModelDefinition[]
}

/** One usable model of a configured provider. */
export interface ActiveModel {
  provider: string
  model: string
  modality: AiModality
  structuredOutput: ModelDefinition['structuredOutput']
  timeZone?: string
  limits: readonly QuotaLimit[]
  modelLimits: readonly QuotaLimit[]
  rates?: UnitRates
  tools?: boolean
  vision?: VisionSupport
  maxPromptChars?: number
  minTimeMs?: number
  dropsReasoningHistory?: boolean
  noToolChoice?: boolean
  reasoningTokens?: number
  reasoningEffort?: ModelDefinition['reasoningEffort']
  direct?: DirectBody
  invalidOutputCodes?: readonly string[]
  toolCall400IsInvalidOutput?: boolean
  apiKey?: string
  baseUrl: string
}
