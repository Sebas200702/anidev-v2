/**
 * Extracts the most specific Better Auth error code from a thrown value.
 *
 * @module domains/auth/utils/map-better-auth-error/better-auth-code
 */

/** Reads `error.code`, then `error.body.code`, then the HTTP `status` label. */
export const getBetterAuthCode = (error: unknown): string => {
  if (!error || typeof error !== 'object') return ''
  const record = error as Record<string, unknown>
  // `status` is a generic HTTP label ('UNAUTHORIZED', 'BAD_REQUEST') that would
  // shadow the specific `body.code`, so it is consulted last.
  const body = record.body
  const bodyRecord =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  const candidates = [
    record.code,
    bodyRecord.code,
    record.status,
    bodyRecord.message,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate
    }
  }
  return ''
}
