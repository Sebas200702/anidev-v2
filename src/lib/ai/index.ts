/**
 * Engine of the server-side AI: free providers rotated within their quotas.
 * The only place that imports the AI SDK; only `@ai` imports this module.
 *
 * @module lib/ai
 */
export { AiError, type AiFailureCode, type AiFailureReason } from './errors'
export { executorFor, type TextTask } from './executors'
export { isAiAvailable } from './providers'
export { type AiRecorder, setAiRecorder } from './recorder'
export { type AiJob, runJob } from './runner'
export * from './sanitize'
export type {
  AiAttemptRecord,
  AiAttemptStatus,
  AiImage,
  AiImagePart,
  AiModality,
  AiResult,
  AiTool,
  AiUsage,
  ModelPreference,
  RunOptions,
} from './types'
