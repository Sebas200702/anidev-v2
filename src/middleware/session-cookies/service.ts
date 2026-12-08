/**
 * Session cookie helpers for auth middleware.
 *
 * @module middleware/session-cookies/service
 */

/** Cookie names that indicate a Better Auth session may be present. */
export const authCookieNames = ['session_token', 'session_data']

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
