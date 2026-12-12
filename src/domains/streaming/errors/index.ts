/**
 * Typed error factories for the streaming domain.
 *
 * @module domains/streaming/errors
 * @remarks
 * Every factory keeps details client-safe: NEVER the resolved upstream URL
 * (which would leak through `meta.details` on `DomainError` bodies) — at most
 * the host name or a stable reason token. Upstream failures use
 * {@link InfraError}: its 503 envelope hides details, so URLs there are
 * log-only.
 */
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/** Streaming is disabled on this deployment (no `STREAM_SIGNING_SECRET`). */
export const streamNotConfigured = () =>
  new DomainError(
    ErrorCodes.STREAM_NOT_CONFIGURED,
    'Streaming is not configured'
  )

/** Signature missing, tampered, or the signed URL expired — HTTP 401. */
export const streamSignatureInvalid = (details?: unknown) =>
  new DomainError(
    ErrorCodes.SIGNATURE_INVALID,
    'Invalid or expired stream signature',
    details
  )

/** No `episode_source` row exists for the signed serial id. */
export const streamSourceNotFound = (details?: unknown) =>
  new DomainError(
    ErrorCodes.STREAM_SOURCE_NOT_FOUND,
    'Stream source not found',
    details
  )

/**
 * The upstream subtitle file answered 4xx. Unlike a 5xx it will not recover on
 * retry, so it maps to 404 and the player stops asking.
 */
export const streamSubtitleUnavailable = (details?: unknown) =>
  new DomainError(
    ErrorCodes.STREAM_SUBTITLE_UNAVAILABLE,
    'Subtitle file is unavailable upstream',
    details
  )

/** A sealed payload did not unseal or did not resolve to an absolute http(s) URL. */
export const streamSourceInvalid = (details?: unknown) =>
  new DomainError(
    ErrorCodes.STREAM_SOURCE_INVALID,
    'Stream source payload is invalid',
    details
  )

/** Upstream host is not in the per-host allow-list — rejected before any fetch. */
export const streamHostNotAllowed = (details?: unknown) =>
  new DomainError(
    ErrorCodes.STREAM_HOST_NOT_ALLOWED,
    'Stream host is not allowed',
    details
  )

/** Upstream fetch failed after the s1→s2 fallback (transport error or non-OK). */
export const streamUpstreamError = (details?: unknown, cause?: unknown) =>
  new InfraError(
    ErrorCodes.STREAM_UPSTREAM_ERROR,
    'Upstream stream fetch failed',
    details,
    cause
  )

/** The `MIRURO_SEAL_KEY` env value is malformed (defensive; env validates too). */
export const streamSealKeyInvalid = () =>
  new InfraError(
    ErrorCodes.STREAM_SEAL_KEY_INVALID,
    'Miruro seal key is malformed'
  )
