/**
 * Account-only routes, closed to anonymous (visitor) sessions.
 *
 * @module middleware/anonymous-gate/service
 * @remarks
 * Anonymous sessions may write the data that later moves into an account
 * (lists, playlists, progress, queue, search history), but never touch the
 * account itself. One list here keeps that policy in one place instead of a
 * check in every route; a real account passes untouched.
 */
import { authRequired } from '@shared/errors/auth-errors'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

/** Auth endpoints that act on the account: password, sessions, email, linking. */
const ACCOUNT_AUTH = /^\/api\/auth\/(password|sessions|verify-email|link)(\/|$)/

/** Profile creation and external list import. */
const ACCOUNT_USER = [/^\/api\/user\/?$/, /^\/api\/user\/lists\/import\/?$/]

/** `/api/user/:userId...` is every `/api/user` child that is not a feature. */
const USER_SCOPED =
  /^\/api\/user\/(?!(continue|import-local|lists|manga-progress|me|playlists|queue|watch-progress)(\/|$))[^/]+(\/|$)/

const READ_METHODS = new Set(['GET', 'HEAD'])

/**
 * `true` when an anonymous session must not call `method pathname`.
 *
 * @remarks
 * Profile reads (`GET /api/user/:userId`) stay open; every write on a user
 * profile, its preferences or images is account-only.
 */
export const isAccountOnlyRoute = (
  pathname: string,
  method: string
): boolean => {
  if (ACCOUNT_AUTH.test(pathname)) return true
  if (ACCOUNT_USER.some((pattern) => pattern.test(pathname))) return true
  return USER_SCOPED.test(pathname) && !READ_METHODS.has(method.toUpperCase())
}

/** The existing `AUTH_REQUIRED` (401) envelope, as a response. */
export const createAccountOnlyResponse = (): Response => {
  const { payload, headers } = createErrorResponse(
    authRequired({ route: 'account-only-route' })
  )
  return jsonResponse(
    payload,
    { ...headers, 'Cache-Control': 'private, no-store' },
    payload.status
  )
}
