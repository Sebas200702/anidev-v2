/**
 * Shared HTTP helpers for Astro API route handlers: validation, envelopes, and error wrapping.
 *
 * @module shared/http
 * @remarks
 * Typical route composition:
 * 1. {@link withZodValidation} — parse `params`, `query`, `body`; return 400 on schema failure
 * 2. {@link withErrorHandling} — run business logic; map throws to JSON envelopes
 * 3. {@link createSuccessResponse} / {@link createErrorResponse} / {@link jsonResponse} — low-level envelope builders
 *
 * @see {@link module:shared/http/with-validation}
 * @see {@link module:shared/http/with-error-handling}
 * @see {@link module:shared/http/create-api-response-util}
 */

export type { ApiEnvelope } from './api-envelope-types'
export {
  createSuccessResponse,
  createErrorResponse,
} from './create-api-response-util'
export {
  jsonResponse,
  mergeResponseHeaders,
} from './api-response-serialize-util'
export { methodNotAllowed } from './method-not-allowed'
export { withErrorHandling } from './with-error-handling'
export { withZodValidation } from './with-validation'
export { postProvider } from './provider-post'
export type {
  ProviderPostFailureReason,
  ProviderPostResult,
} from './provider-post-types'
