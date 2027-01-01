/**
 * Adds or clears the cookie that tells edge-cached pages somebody is signed in.
 *
 * @module middleware/session-hint
 */
import { buildSessionHintCookie } from '@middleware/session-cookies'
import { appendSetCookie, sessionHintToSet } from './request-guards'

export const applySessionHint = <T>(
  response: T,
  /** Without the locale prefix. */
  pathname: string,
  { url, locals }: { url: URL; locals: App.Locals },
  state: Parameters<typeof sessionHintToSet>[3]
): T => {
  if (!(response instanceof Response)) return response
  const hint = sessionHintToSet(response, pathname, locals.user, state)
  if (hint === null) return response
  const secure = url.protocol === 'https:'
  return appendSetCookie(response, buildSessionHintCookie(hint, secure)) as T
}
