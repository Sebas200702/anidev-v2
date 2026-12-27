/**
 * Server-side AI over free providers, rotated within their quotas. The only
 * place that imports the AI SDK.
 *
 * @module lib/ai
 */
export { type AgentDefinition, defineAgent } from './agent'
export { AiError, type AiFailureCode, type AiFailureReason } from './errors'
export { isAiAvailable } from './providers'
export { type AiRecorder, setAiRecorder } from './recorder'
export type {
  AiAttemptRecord,
  AiAttemptStatus,
  AiModality,
  AiResult,
  AiUsage,
  ModelPreference,
  RunOptions,
} from './types'
