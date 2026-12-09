/**
 * Errors raised by the MyAnimeList / AniList list import.
 *
 * @module domains/user/errors/list-import-errors
 * @remarks
 * - `IMPORT_USER_NOT_FOUND` → HTTP 404 (unknown user or private list).
 * - `PROVIDER_NOT_CONFIGURED` → HTTP 404 (no `MAL_CLIENT_ID` on this deployment).
 * - `EXTERNAL_API_ERROR` → HTTP 503 with `Retry-After` (provider down,
 *   throttled, timed out or answering an unexpected body).
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { InfraError } from '@shared/errors/infra-error'

/** The provider has no public list for this username. */
export class ImportUserNotFoundError extends DomainError {
  constructor(provider: string, username: string) {
    super(
      ErrorCodes.IMPORT_USER_NOT_FOUND,
      'No public list found for this username',
      { provider, username }
    )
  }
}

/**
 * Builds the 404 error for an unknown user or a private list.
 *
 * @param provider - List provider (`anilist` or `mal`)
 * @param username - Username the caller asked for
 */
export const importUserNotFound = (provider: string, username: string) =>
  new ImportUserNotFoundError(provider, username)

/**
 * Builds the 404 error for a provider without credentials.
 *
 * @param provider - List provider that lacks configuration
 */
export const listImportProviderNotConfigured = (provider: string) =>
  new DomainError(
    ErrorCodes.PROVIDER_NOT_CONFIGURED,
    'List import provider is not configured',
    { provider }
  )

/**
 * Builds the 503 error for a provider failure.
 *
 * @param provider - List provider that failed
 * @param reason - Short machine-readable cause (`status 429`, `timeout`, …)
 * @param cause - Original error, when one was thrown
 */
export const listImportUpstreamError = (
  provider: string,
  reason: string,
  cause?: unknown
) =>
  new InfraError(
    ErrorCodes.EXTERNAL_API_ERROR,
    'List provider is unavailable, try again later',
    { provider, reason },
    cause
  )
