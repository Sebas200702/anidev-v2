/**
 * Maps {@link AuthError} instances to 401/403/400 HTTP responses.
 *
 * @module shared/errors/auth-error-http-map
 */
import type { AuthError } from '@shared/errors/app-error'
import { type ErrorCode, ErrorCodes } from '@shared/errors/codes'
import type { HttpErrorResponse } from '@shared/errors/http-error-types'
import { logger } from '@utils/logger-util'
import { buildAppErrorBody, toLoggableError } from './error-http-shared'

/**
 * Auth error codes that map to **401 Unauthorized**.
 *
 * @remarks
 * Used by {@link mapAuthErrorToHttp}. All other recognized {@link AuthError} codes fall through
 * to {@link ErrorCodes.AUTH_FORBIDDEN} (403) when explicitly matched.
 *
 * @internal
 */
const UNAUTHORIZED_AUTH_CODES = new Set<ErrorCode>([
  ErrorCodes.AUTH_REQUIRED,
  ErrorCodes.AUTH_INVALID_TOKEN,
  ErrorCodes.AUTH_SESSION_EXPIRED,
])

/**
 * Auth error codes that map to **403 Forbidden**.
 *
 * @internal
 */
const FORBIDDEN_AUTH_CODES = new Set<ErrorCode>([
  ErrorCodes.AUTH_FORBIDDEN,
  ErrorCodes.USER_UNAUTHORIZED,
])

/**
 * Maps {@link AuthError} instances to 401 or 403 responses.
 *
 * @param error - Authentication or authorization failure
 * @returns HTTP response for recognized auth codes, or `undefined` if the code is not handled here
 *
 * @remarks
 * - **401**: `AUTH_REQUIRED`, `AUTH_INVALID_TOKEN`, `AUTH_SESSION_EXPIRED` — logged at `debug`.
 * - **400**: `VALIDATION_ERROR` (e.g. {@link RegistrationFailedError}) — logged at `debug`.
 * - **403**: `AUTH_FORBIDDEN`, `USER_UNAUTHORIZED` — logged at `debug`.
 * - Unrecognized {@link AuthError} codes return `undefined` so {@link mapErrorToHttp} can fall through
 *   to generic unknown-error handling.
 *
 * @internal
 */
export const mapAuthErrorToHttp = (
  error: AuthError
): HttpErrorResponse | undefined => {
  if (error.code === ErrorCodes.VALIDATION_ERROR) {
    logger.debug({ err: toLoggableError(error) }, 'Auth error - validation')
    return {
      status: 400,
      body: buildAppErrorBody(error),
    }
  }

  if (UNAUTHORIZED_AUTH_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Auth error - unauthorized')
    return {
      status: 401,
      body: buildAppErrorBody(error),
    }
  }

  if (FORBIDDEN_AUTH_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Auth error - forbidden')
    return {
      status: 403,
      body: buildAppErrorBody(error),
    }
  }

  return undefined
}
