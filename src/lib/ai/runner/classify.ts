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
}

const SHORT_MS = 30_000
const RATE_LIMIT_MS = 60_000
const AUTH_MS = 3_600_000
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

const fromStatus = (code: number, error: APICallError): Failure => {
  if (code === 429) {
    const header = error.responseHeaders?.['retry-after']
    return failure('rate-limited', retryAfterMs(header))
  }
  if (code === 401 || code === 403) return failure('auth-error', AUTH_MS)
  if (code === 408) return failure('timeout', SHORT_MS)
  if (code >= 400 && code < 500) return failure('bad-request', 0)
  return failure('server-error', SHORT_MS)
}

/** A caller abort is charged like a timeout and blames no provider. */
export const ABORTED: Failure = failure('aborted', 0)

export const classify = (error: unknown): Failure => {
  if (APICallError.isInstance(error) && error.statusCode !== undefined) {
    return fromStatus(error.statusCode, error)
  }
  const links = chain(error)
  const names = links.map((link) => link.name)
  if (names.includes('TimeoutError') || names.includes('AbortError')) {
    return failure('timeout', SHORT_MS)
  }
  const isUnreachable = links.some((l) => UNREACHABLE.has(String(l.code)))
  return failure('network-error', SHORT_MS, !isUnreachable)
}
