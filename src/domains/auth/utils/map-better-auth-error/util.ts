/**
 * Maps Better Auth errors to domain-specific auth errors.
 *
 * @module domains/auth/utils/map-better-auth-error/util
 * @remarks
 * Central error normalization layer between Better Auth server API calls and the
 * application's {@link AuthError} hierarchy. Inspects lowercased error messages from
 * Better Auth and returns typed errors suitable for {@link mapErrorToHttp}.
 *
 * **Message pattern mapping** (case-insensitive substring match on `error.message`):
 *
 * | Pattern | Domain error | Error code | HTTP via {@link mapErrorToHttp} |
 * |---------|--------------|------------|----------------------------------|
 * | contains `"invalid"` **and** `"credential"` | {@link InvalidCredentialsError} | `AUTH_INVALID_TOKEN` | **401** Unauthorized |
 * | `PASSWORD_TOO_LONG` code | {@link ValidationError} | `VALIDATION_ERROR` | **400** Bad Request |
 * | contains `"session"` **and** `"expired"` | {@link SessionExpiredError} | `AUTH_SESSION_EXPIRED` | **401** Unauthorized |
 * | contains `"already exists"` **or** `"duplicate"` | {@link RegistrationFailedError} | `VALIDATION_ERROR` | validation semantic |
 * | contains `"unauthorized"` **or** `"forbidden"` | {@link AuthError} | `AUTH_FORBIDDEN` | **403** Forbidden |
 * | non-`Error` value or unmatched `Error` | {@link AuthError} | `AUTH_REQUIRED` | **401** Unauthorized |
 *
 * The Better Auth code is read from `error.code`, then `error.body.code`, and only
 * then the generic HTTP `error.status` label, so the specific code is never shadowed.
 *
 * Original Better Auth errors are preserved in `details` on domain error instances
 * for server-side logging without exposing raw messages to clients.
 *
 * @see {@link credentialsService} — login/register error consumer
 * @see {@link sessionService} — session lookup/logout error consumer
 * @see {@link mapErrorToHttp} — HTTP status mapping for returned errors
 */
import { AuthError, ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { getBetterAuthCode } from './better-auth-code'
import {
  InvalidCredentialsError,
  RegistrationFailedError,
  SessionExpiredError,
} from '@auth/errors'

/**
 * Normalizes Better Auth failures into typed application auth errors.
 *
 * @param error - Raw thrown value from Better Auth `signInEmail`, `signUpEmail`,
 *   `getSession`, or `signOut`
 * @returns A domain {@link AuthError} subclass (or generic {@link AuthError}) suitable
 *   for {@link mapErrorToHttp}; never re-throws the original value
 *
 * @remarks
 * Matching rules: see the pattern table in the module remarks.
 *
 * @see {@link InvalidCredentialsError}
 * @see {@link SessionExpiredError}
 * @see {@link RegistrationFailedError}
 * @see {@link mapErrorToHttp}
 *
 * @example
 * ```typescript
 * import { mapBetterAuthError } from '@auth/utils/map-better-auth-error'
 *
 * try {
 *   await auth.api.signInEmail({ body, headers })
 * } catch (error) {
 *   throw mapBetterAuthError(error) // InvalidCredentialsError for bad password
 * }
 * ```
 *
 * @example
 * ```typescript
 * // Duplicate email during sign-up
 * mapBetterAuthError(new Error('User already exists'))
 * // → RegistrationFailedError { code: 'VALIDATION_ERROR', message: 'User already exists' }
 * ```
 *
 * @example
 * ```typescript
 * // Unmatched error
 * mapBetterAuthError(new Error('Network timeout'))
 * // → AuthError { code: 'AUTH_REQUIRED', message: 'Authentication failed' }
 * ```
 */
export const mapBetterAuthError = (error: unknown): Error => {
  const betterAuthCode = getBetterAuthCode(error).toUpperCase()
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error).toLowerCase()

  if (
    betterAuthCode.includes('INVALID_EMAIL_OR_PASSWORD') ||
    betterAuthCode.includes('INVALID_CREDENTIAL') ||
    (message.includes('invalid') && message.includes('credential'))
  ) {
    return new InvalidCredentialsError(undefined, error)
  }

  if (betterAuthCode.includes('PASSWORD_TOO_LONG')) {
    return new ValidationError(
      ErrorCodes.VALIDATION_ERROR,
      'Password is too long',
      undefined,
      error
    )
  }

  if (
    betterAuthCode.includes('SESSION_EXPIRED') ||
    betterAuthCode.includes('INVALID_TOKEN') ||
    (message.includes('session') && message.includes('expired'))
  ) {
    return new SessionExpiredError(undefined, error)
  }

  if (
    betterAuthCode.includes('USER_ALREADY_EXISTS') ||
    betterAuthCode.includes('ALREADY_EXISTS') ||
    message.includes('already exists') ||
    message.includes('duplicate')
  ) {
    // Neutral registration outcome: keep the response generic so a duplicate
    // account cannot be enumerated; the underlying error stays in `cause`.
    return new RegistrationFailedError(
      'Registration could not be completed',
      undefined,
      error
    )
  }

  if (
    betterAuthCode.includes('FORBIDDEN') ||
    message.includes('unauthorized') ||
    message.includes('forbidden')
  ) {
    return new AuthError(
      ErrorCodes.AUTH_FORBIDDEN,
      error instanceof Error ? error.message : 'Forbidden',
      undefined,
      error
    )
  }

  return new AuthError(
    ErrorCodes.AUTH_REQUIRED,
    'Authentication failed',
    undefined,
    error
  )
}
