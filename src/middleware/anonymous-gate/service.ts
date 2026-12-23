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
import { ErrorCodes } from '@shared/errors/codes'
import { ValidationError } from '@shared/errors/validation-error'
import { authRequired } from '@shared/errors/auth-errors'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'

/** Auth endpoints that act on the account: password, sessions, email, linking. */
const ACCOUNT_AUTH = /^\/api\/auth\/(password|sessions|verify-email|link)(\/|$)/

/** Profile creation and external list import. */
const ACCOUNT_USER = [/^\/api\/user\/?$/, /^\/api\/user\/lists\/import\/?$/]

/** Opening an AniParty and going into one; the rest needs to be inside. */
const ACCOUNT_PARTY = /^\/api\/party-rooms(\/[^/]+\/join)?$/

/** `/api/user/:userId...` is every `/api/user` child that is not a feature. */
const USER_SCOPED =
  /^\/api\/user\/(?!(continue|import-local|lists|manga-progress|me|playlists|queue|watch-progress)(\/|$))[^/]+(\/|$)/

const READ_METHODS = new Set(['GET', 'HEAD'])

/** Astro decodes a path at most this many times before refusing it. */
const MAX_DECODE_ITERATIONS = 10

/**
 * The path the router will match, in the form the patterns above expect.
 *
 * @remarks
 * Astro routes on the fully decoded path (`decodeURI` until it stops
 * changing), so `/api/auth/s%65ssions` reaches the sessions handler. The gate
 * decodes the same way (an encoded `/` stays `%2F`, as in `decodeURI`),
 * collapses repeated slashes, drops the trailing slash and lowercases, so
 * every spelling of an account-only route lands on the same string.
 *
 * @param pathname - Raw `url.pathname`
 * @returns The normalized path, or `null` when the encoding is malformed or
 * nested deeper than Astro decodes
 */
export const normalizeRoutePath = (pathname: string): string | null => {
  let current = pathname
  try {
    for (let i = 0; ; i++) {
      const decoded = decodeURI(current)
      if (decoded === current) break
      if (i >= MAX_DECODE_ITERATIONS) return null
      current = decoded
    }
  } catch {
    // Only the first decode may fail: later failures mean "decoded as far as
    // it goes", the same as Astro.
    if (current === pathname) return null
  }
  const collapsed = current.replace(/\/{2,}/g, '/').toLowerCase()
  return collapsed.length > 1 ? collapsed.replace(/\/$/, '') : collapsed
}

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
  const path = normalizeRoutePath(pathname)
  // A malformed path matches nothing: the middleware answers it with 400.
  if (path === null) return false
  if (ACCOUNT_AUTH.test(path)) return true
  if (ACCOUNT_USER.some((pattern) => pattern.test(path))) return true
  const isScoped = USER_SCOPED.test(path) || ACCOUNT_PARTY.test(path)
  return isScoped && !READ_METHODS.has(method.toUpperCase())
}

/** 400 for a path whose encoding the router would refuse. */
export const createMalformedPathResponse = (): Response => {
  const { payload, headers } = createErrorResponse(
    new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Malformed request path')
  )
  return jsonResponse(
    payload,
    { ...headers, 'Cache-Control': 'private, no-store' },
    payload.status
  )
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
