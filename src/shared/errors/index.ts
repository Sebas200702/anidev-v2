/**
 * Shared error types, stable codes, factory helpers, and HTTP mapping utilities.
 *
 * @module shared/errors
 * @remarks
 * Central export for the application error model. Domain code should throw {@link DomainError},
 * {@link ValidationError}, {@link AuthError}, or {@link InfraError} (or use factories) so API routes
 * can rely on {@link mapErrorToHttp} for consistent status codes and JSON bodies.
 *
 * @see {@link module:shared/errors/app-error} — class hierarchy
 * @see {@link module:shared/errors/codes} — `ErrorCodes` constants
 * @see {@link module:shared/errors/map-error-to-http} — HTTP status mapping and Sentry rules
 */

export type { ErrorSeverity } from './base-error'
export { BaseError } from './base-error'
export {
  DomainError,
  InfraError,
  ValidationError,
  AuthError,
} from './app-error'
export {
  authRequired,
  authInvalidToken,
  authSessionExpired,
  authForbidden,
} from './auth-errors'
export { ErrorCodes, type ErrorCode } from './codes'
export { dbError, wrapDb } from './db-errors'
export type { HttpErrorBody, HttpErrorResponse } from './http-error-types'
export { mapErrorToHttp } from './map-error-to-http'
// error-http-maps functions are internal to mapErrorToHttp
