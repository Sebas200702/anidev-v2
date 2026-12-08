/**
 * Strips credential-bearing fields from a Better Auth session record.
 *
 * @module domains/auth/utils/public-session/util
 * @remarks
 * `auth.api.getSession` returns the raw session row, including the bearer
 * `token` and the client fingerprint (`ipAddress`, `userAgent`). None of those
 * belong in a browser-readable payload, so the session endpoint serializes
 * through an explicit allow-list instead of a deny-list: a field added to the
 * row later stays private until it is listed here.
 */

/** Session fields that are safe to expose to the client. */
const PUBLIC_SESSION_FIELDS = [
  'id',
  'userId',
  'expiresAt',
  'createdAt',
  'updatedAt',
] as const

/**
 * Picks the public fields of a session record.
 *
 * @param session - Raw Better Auth session row
 * @returns A new object with only {@link PUBLIC_SESSION_FIELDS}
 *
 * @example
 * ```typescript
 * toPublicSession({ id: 's1', userId: 'u1', token: 'secret' })
 * // → { id: 's1', userId: 'u1' }
 * ```
 */
export const toPublicSession = (
  session: Record<string, unknown>
): Record<string, unknown> =>
  Object.fromEntries(
    PUBLIC_SESSION_FIELDS.filter((field) => field in session).map((field) => [
      field,
      session[field],
    ])
  )
