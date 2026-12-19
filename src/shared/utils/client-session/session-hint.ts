/**
 * Lightweight `anidev_signed_in` session hint cookie.
 *
 * @module shared/utils/client-session/session-hint
 */

export const SESSION_HINT_COOKIE = 'anidev_signed_in'

/** True when the lightweight `anidev_signed_in` session hint cookie is set. */
export const hasSessionHintCookie = (): boolean => {
  if (typeof document === 'undefined') return false
  return document.cookie.split(';').some((entry) => {
    const [name, value] = entry.trim().split('=')
    return name === SESSION_HINT_COOKIE && Boolean(value)
  })
}
