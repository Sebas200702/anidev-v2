/**
 * Current session lookup API endpoint.
 *
 * @module pages/api/auth/session
 *
 * **Route:** `GET /api/auth/session`
 *
 * **Authentication:** Session optional — resolves the active session from cookies when
 * present. Not listed in {@link publicRoutes}; unauthenticated callers receive
 * `data: null` (status `200`) rather than a 401.
 *
 * Returns the current Better Auth session and user object for client-side auth state.
 *
 * @see {@link sessionResponseSchema} — expected session payload shape
 * @see {@link sessionService.getSession} — Better Auth session lookup service
 * @see {@link mapErrorToHttp} — error-to-HTTP mapping via {@link withErrorHandling}
 */

import type { APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { sessionService } from '@auth/services'
import { toPublicSession } from '@auth/utils/public-session'
import { userRepository } from '@user/repositories/user'
import { resolveProfileStatus } from '@user/utils/profile-status'

const PRIVATE_NO_STORE = 'private, no-store'

/**
 * Returns the active session and user from request cookies or headers.
 *
 * @remarks
 * **Request**
 *
 * No params, query, or body. Forwards the incoming `Cookie` header to Better Auth.
 *
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: {
 *     user: { id: string; email: string; name: string; ... }
 *     session: { id: string; userId: string; expiresAt: string;
 *                createdAt: string; updatedAt: string }
 *     profileStatus: 'missing' | 'incomplete' | 'complete'
 *   } | null
 *   status: 200
 *   meta: {}
 * }
 * ```
 *
 * `session.token`, `session.ipAddress` and `session.userAgent` are never exposed (see
 * {@link toPublicSession}). When no session cookies are present or the user is
 * unauthenticated, `data` is `null` with status `200`.
 *
 * **Headers**: always `Cache-Control: private, no-store`; Better Auth's refresh
 * `Set-Cookie` headers are forwarded when present.
 *
 * **Error responses** (JSON envelope: `{ data: null, status, error, meta }`)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 401 | `AUTH_SESSION_EXPIRED` | Session token is present but expired |
 * | 401 | `AUTH_INVALID_TOKEN` | Session token is malformed or invalid |
 * | 401 | `AUTH_REQUIRED` | Better Auth returns an unmapped authentication failure |
 * | 403 | `AUTH_FORBIDDEN` | Better Auth rejects the session lookup |
 * | 500 | `DB_ERROR` | Database error during session resolution |
 * | 500 | `UNKNOWN_ERROR` | Unhandled throwable |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/auth/session" -b cookies.txt
 * ```
 *
 * @example
 * ```typescript
 * const res = await fetch('/api/auth/session', { credentials: 'include' })
 * const { data } = await res.json()
 * // data: null when signed out; otherwise data.user / data.session
 * // data.profileStatus: 'missing' | 'incomplete' | 'complete' (onboarding)
 * ```
 */
export const GET: APIRoute = withErrorHandling(async ({ request }) => {
  const { data: session, headers } = await sessionService.getSession(
    request.headers
  )
  // Forward Better Auth's refresh `Set-Cookie` and forbid shared caches: the
  // body is per-user.
  const responseHeaders = new Headers(headers)
  responseHeaders.set('Cache-Control', PRIVATE_NO_STORE)

  if (!session) {
    return { data: null, status: 200, meta: {}, headers: responseHeaders }
  }

  const profile = await userRepository.getUserProfileById(session.user.id)
  return {
    data: {
      ...session,
      session: session.session ? toPublicSession(session.session) : null,
      profileStatus: resolveProfileStatus(profile),
    },
    status: 200,
    meta: {},
    headers: responseHeaders,
  }
})
