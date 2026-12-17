/**
 * Session cookie helpers for auth middleware.
 *
 * @module middleware/session-cookies/service
 */

/** Cookie names that indicate a Better Auth session may be present. */
export const authCookieNames = ['session_token', 'session_data']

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
 * Names are matched exactly, with the `__Secure-` prefix Better Auth adds over
 * HTTPS, so `x_session_token=` or a value containing `session_token=` do not
 * count.
 */
export const hasAuthCookie = (cookieHeader: string | null) => {
  if (!cookieHeader) return false
  return cookieHeader.split(';').some((pair) => {
    const name = pair
      .split('=', 1)[0]
      .trim()
      .replace(/^__Secure-/, '')
    return authCookieNames.some(
      (authName) => name === authName || name.endsWith(`.${authName}`)
    )
  })
}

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
