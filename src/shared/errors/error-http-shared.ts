/**
 * Log-safe error shape and standard HTTP body shared by the per-class HTTP
 * error mappers.
 *
 * @module shared/errors/error-http-shared
 */
import { BaseError } from '@shared/errors/base-error'
import { ResponseValidationError } from '@shared/errors/response-validation-error'
import type { HttpErrorBody } from '@shared/errors/http-error-types'

/**
 * Reduces schema issues to `{ path, message }` pairs.
 *
 * @remarks Received values are never copied: they may carry signed URLs.
 *
 * @internal
 */
const summarizeIssues = (
  details: unknown
): { path: string; message: string }[] =>
  Array.isArray(details)
    ? details.map((issue: { path?: unknown; message?: unknown }) => ({
        path: Array.isArray(issue?.path) ? issue.path.join('.') : '',
        message: String(issue?.message ?? ''),
      }))
    : []

/**
 * Extracts the log-safe shape of an application error.
 *
 * @param error - Application error which may carry PII in `details`/`cause`
 * @returns `{ name, code, message, stack }` — stack kept for debugging,
 * `details`/`cause` dropped (Sentry already receives the full error via
 * {@link captureError})
 *
 * @internal
 */
export const toLoggableError = (error: unknown) => {
  if (error instanceof ResponseValidationError) {
    return {
      name: error.name,
      code: error.code,
      message: error.message,
      issues: summarizeIssues(error.details),
      stack: error.stack,
    }
  }
  if (error instanceof BaseError) {
    return {
      name: error.name,
      code: error.code,
      message: error.message,
      stack: error.stack,
    }
  }
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack }
  }
  return { message: String(error) }
}

/**
 * Builds the standard HTTP error body from a {@link BaseError} instance.
 *
 * @param error - Application error with `code`, `message`, and optional `details`
 * @returns Body where `meta.details` echoes `error.details` when defined
 *
 * @internal
 */
export const buildAppErrorBody = (error: BaseError): HttpErrorBody => {
  return {
    code: error.code,
    message: error.message,
    meta: { details: error.details },
  }
}
