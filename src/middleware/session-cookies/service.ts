/**
 * Session cookie helpers for auth middleware.
 *
 * @module middleware/session-cookies/service
 */
import { getSessionCookie } from 'better-auth/cookies'

/** Non-HttpOnly hint cookie read by the client before calling `/api/user/me`. */
export const SESSION_HINT_COOKIE = 'anidev_signed_in'

/**
 * Clears authenticated actor state on request locals.
 */
export const clearSession = (locals: App.Locals) => {
  locals.user = null
  locals.session = null
}

/**
 * Detects whether the raw `Cookie` header carries a Better Auth session cookie.
 *
 * @remarks
 * Optimistic presence check only (no signature or expiry validation), done
 * with Better Auth's `getSessionCookie`, which handles the `__Secure-` prefix
 * and exact cookie names. `session_data` is not checked: cookieCache is not
 * enabled in `lib/auth/server`.
 */
export const hasAuthCookie = (cookieHeader: string | null): boolean =>
  cookieHeader !== null &&
  getSessionCookie(new Headers({ cookie: cookieHeader })) !== null

/**
 * Detects whether the raw `Cookie` header carries the non-HttpOnly session hint
 * cookie (`anidev_signed_in=1`).
 */
export const hasSessionHintCookie = (cookieHeader: string | null): boolean => {
  if (!cookieHeader) return false
  return cookieHeader.split(';').some((pair) => {
    const eqIndex = pair.indexOf('=')
    if (eqIndex === -1) return false
    const name = pair.slice(0, eqIndex).trim()
    const value = pair.slice(eqIndex + 1).trim()
    return name === SESSION_HINT_COOKIE && value === '1'
  })
}

const getSetCookieHeaders = (headers: Headers): string[] => {
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie()
  }
  const single = headers.get('set-cookie')
  return single ? [single] : []
}

const parseSessionTokenCookie = (
  header: string
): { isSessionToken: boolean; isClearing: boolean } => {
  const parts = header.split(';').map((part) => part.trim())
  const first = parts[0] ?? ''
  const eqIndex = first.indexOf('=')
  if (eqIndex === -1) return { isSessionToken: false, isClearing: false }

  const name = first
    .slice(0, eqIndex)
    .trim()
    .replace(/^__Secure-/, '')
  const isSessionToken =
    name === 'session_token' || name.endsWith('.session_token')
  if (!isSessionToken) return { isSessionToken: false, isClearing: false }

  const value = first.slice(eqIndex + 1).trim()
  const hasZeroMaxAge = parts
    .slice(1)
    .some((attr) => /^max-age\s*=\s*0$/i.test(attr))
  return {
    isSessionToken: true,
    isClearing: value.length === 0 || hasZeroMaxAge,
  }
}

/**
 * Returns `true` when `Set-Cookie` headers issue a non-empty Better Auth
 * `session_token` cookie (not clearing it with `Max-Age=0` or an empty value).
 */
export const setsSessionCookie = (headers: Headers): boolean =>
  getSetCookieHeaders(headers).some((header) => {
    const { isSessionToken, isClearing } = parseSessionTokenCookie(header)
    return isSessionToken && !isClearing
  })

/**
 * Returns `true` when `Set-Cookie` headers clear the Better Auth
 * `session_token` cookie (empty value or `Max-Age=0`).
 */
export const clearsSessionCookie = (headers: Headers): boolean =>
  getSetCookieHeaders(headers).some((header) => {
    const { isSessionToken, isClearing } = parseSessionTokenCookie(header)
    return isSessionToken && isClearing
  })

/**
 * Builds the `Set-Cookie` header value for the non-HttpOnly session hint cookie.
 */
export const buildSessionHintCookie = (
  signedIn: boolean,
  secure: boolean
): string => {
  const base = signedIn
    ? `${SESSION_HINT_COOKIE}=1; Path=/; SameSite=Lax`
    : `${SESSION_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
  return secure ? `${base}; Secure` : base
}
