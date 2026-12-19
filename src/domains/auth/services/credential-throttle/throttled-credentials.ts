/**
 * Shared login/register flow: lockout check, credential exchange, failure
 * accounting and response shaping.
 *
 * @module domains/auth/services/credential-throttle/throttled-credentials
 */
import { RateLimitedError } from '@shared/errors/app-error'
import {
  checkCredentialLockout,
  clearCredentialFailures,
  getClientIpFromHeaders,
  recordCredentialFailure,
} from './service'

/** Result of a Better Auth credential exchange. */
interface CredentialResult {
  data: unknown
  headers: Headers
}

/** Options of {@link runThrottledCredentials}. */
interface ThrottledCredentialsOptions {
  request: Request
  email: string
  /** Successful HTTP status of the endpoint. */
  status: number
  /** Performs the credential exchange. */
  exchange: () => Promise<CredentialResult>
  /** Errors that count as a failed credential attempt. */
  failureError: new (
    ...args: never[]
  ) => Error
}

/** Drops the session `token` from an object payload, keeps anything else. */
const sanitizeData = (data: unknown): unknown => {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const { token: _token, ...rest } = data as Record<string, unknown>
    return rest
  }
  return data
}

/**
 * Runs a credential exchange behind the lockout and failure counters.
 *
 * @throws {RateLimitedError} When the caller or email is locked out.
 */
export const runThrottledCredentials = async ({
  request,
  email,
  status,
  exchange,
  failureError,
}: ThrottledCredentialsOptions) => {
  const ip = getClientIpFromHeaders(request.headers)
  const lockout = await checkCredentialLockout(ip, email)
  if (lockout.locked) {
    throw new RateLimitedError(lockout.retryAfter)
  }

  try {
    const result = await exchange()

    await clearCredentialFailures(ip, email)

    return {
      data: sanitizeData(result.data),
      status,
      meta: {},
      headers: result.headers,
    }
  } catch (error) {
    if (error instanceof failureError) {
      await recordCredentialFailure(ip, email)
    }
    throw error
  }
}
