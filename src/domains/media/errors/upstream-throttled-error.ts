/**
 * Upstream media host is throttling us.
 *
 * @module domains/media/errors/upstream-throttled-error
 * @remarks
 * Raised when the host answers `429`/`503` after every retry, or when a
 * request waits too long for a per-host slot. It is an {@link InfraError}
 * (HTTP 503, Sentry), but the `/media` route overrides the generic
 * `Retry-After: 30` with {@link UpstreamThrottledError.retryAfterSeconds}: a
 * player seeking through a video should retry in seconds, not half a minute.
 */
import { ErrorCodes } from '@shared/errors/codes'
import { InfraError } from '@shared/errors/infra-error'

/** Seconds a client should wait before retrying a throttled media request. */
export const MEDIA_THROTTLED_RETRY_AFTER_SECONDS = 2

export class UpstreamThrottledError extends InfraError {
  /** Value for the response `Retry-After` header. */
  readonly retryAfterSeconds = MEDIA_THROTTLED_RETRY_AFTER_SECONDS

  /**
   * @param message - Human-readable cause
   * @param details - Structured context for logs
   */
  constructor(message: string, details?: unknown) {
    super(ErrorCodes.EXTERNAL_API_ERROR, message, details)
  }
}
