/**
 * Turns a transport error into what the runner does about it.
 *
 * @module lib/ai/runner/classify
 */
import { APICallError } from 'ai'
import type { AiAttemptStatus } from '@lib/ai/types'

export interface Failure {
  status: AiAttemptStatus
  /** Pause of the provider; `0` for none. */
  cooldownMs: number
  /** The key or the connection is shared by every model of the provider. */
  isProviderWide: boolean
  /** `false` only when the request surely never left. */
  wasReached: boolean
  /** Status of the provider's answer, when it gave one. */
  httpStatus?: number
}

const SHORT_MS = 30_000
const RATE_LIMIT_MS = 60_000
const LONG_MS = 3_600_000
const MAX_RETRY_AFTER_MS = 86_400_000

/** Errors raised while connecting (Node and Bun codes). */
const UNREACHABLE = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'UND_ERR_CONNECT_TIMEOUT',
  'ConnectionRefused',
  'FailedToOpenSocket',
])

const chain = (error: unknown, depth = 0): Record<string, unknown>[] =>
  typeof error === 'object' && error !== null && depth < 5
    ? [
        error as Record<string, unknown>,
        ...chain((error as { cause?: unknown }).cause, depth + 1),
      ]
    : []

const retryAfterMs = (header: string | undefined): number => {
  if (!header) return RATE_LIMIT_MS
  const seconds = Number(header)
  const ms = Number.isNaN(seconds)
    ? Date.parse(header) - Date.now()
    : seconds * 1000
  return ms > 0 ? Math.min(ms, MAX_RETRY_AFTER_MS) : RATE_LIMIT_MS
}

const failure = (
  status: AiAttemptStatus,
  cooldownMs: number,
  wasReached = true
): Failure => ({
  status,
  cooldownMs,
  wasReached,
  isProviderWide: status === 'auth-error' || status === 'network-error',
})

/** The provider's error code, read from the body; the body goes nowhere. */
const errorCode = ({ responseBody }: APICallError): string => {
  try {
    return String(JSON.parse(responseBody ?? '').error.code)
  } catch {
    return ''
  }
}

const fromStatus = (code: number, error: APICallError): Failure => {
  if (code === 429) {
    const header = error.responseHeaders?.['retry-after']
    return failure('rate-limited', retryAfterMs(header))
  }
  if (code === 401 || code === 403) return failure('auth-error', LONG_MS)
  if (code === 408) return failure('timeout', SHORT_MS)
  if ([402, 404, 410].includes(code)) return failure('rejected', LONG_MS)
  if (code === 413) return failure('rejected', 0)
  if (code >= 400 && code < 500) return failure('bad-request', 0)
  return failure('server-error', SHORT_MS)
}

/** A caller abort is charged like a timeout and blames no provider. */
export const ABORTED: Failure = failure('aborted', 0)

/** @param isToolCall400 - A 400 here means the model wrote a bad tool call */
export const classify = (
  error: unknown,
  invalidOutputCodes: readonly string[] = [],
  isToolCall400 = false
): Failure => {
  if (APICallError.isInstance(error) && error.statusCode !== undefined) {
    const isMismatch =
      error.statusCode === 400 &&
      (isToolCall400 || invalidOutputCodes.includes(errorCode(error)))
    return isMismatch
      ? failure('invalid-output', 0)
      : { ...fromStatus(error.statusCode, error), httpStatus: error.statusCode }
  }
  const links = chain(error)
  const names = links.map((link) => link.name)
  if (names.includes('TimeoutError') || names.includes('AbortError')) {
    return failure('timeout', SHORT_MS)
  }
  const isUnreachable = links.some((l) => UNREACHABLE.has(String(l.code)))
  return failure('network-error', SHORT_MS, !isUnreachable)
}
