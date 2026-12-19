/**
 * Request-level helpers for the auth middleware: request ids, session hint
 * cookie decisions, anonymous gate and rate-limit denial.
 *
 * @module middleware/request-guards
 */
import { isRealUser } from '@auth/utils/is-real-user'
import {
  createAccountOnlyResponse,
  createMalformedPathResponse,
  isAccountOnlyRoute,
  normalizeRoutePath,
} from '@middleware/anonymous-gate'
import {
  ANONYMOUS_SIGN_IN_PATH,
  enforceMemoryRateLimit,
  enforceRateLimit,
  getClientIp,
  resolveRateLimit,
} from '@middleware/rate-limit'
import {
  clearsSessionCookie,
  setsSessionCookie,
} from '@middleware/session-cookies'
import { userAppearanceService } from '@user/services/user-appearance'
import { logger } from '@utils/logger-util'
import type { APIContext } from 'astro'

/** Accepted inbound `x-request-id`; anything else is replaced (log injection). */
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/

/** Paths that never need a session, so no auth lookup is spent on them. */
export const SESSION_FREE_PREFIXES = [
  '/media/',
  '/og/',
  '/api/health',
  '/showcase',
]

export const appendSetCookie = <T>(response: T, cookie: string): T => {
  if (!(response instanceof Response)) return response
  const headers = new Headers(response.headers)
  headers.append('Set-Cookie', cookie)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  }) as T
}

export const resolveRequestId = (incoming: string | null): string =>
  incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : crypto.randomUUID()

export interface SessionHintState {
  hasHint: boolean
  authChecked: boolean
  isSessionFree: boolean
}

/**
 * Value of the session hint cookie to append to `response`, or `null` to leave
 * it alone. The hint means "has an account": the anonymous endpoint's session
 * is a visitor, so it gets none (a later sign-in sets it).
 */
export const sessionHintToSet = (
  response: Response,
  pathname: string,
  user: App.Locals['user'],
  state: SessionHintState
): boolean | null => {
  if (setsSessionCookie(response.headers)) {
    return pathname.startsWith(ANONYMOUS_SIGN_IN_PATH) ? null : true
  }
  if (clearsSessionCookie(response.headers)) return false
  const realUser = isRealUser(user)
  if (realUser && !state.hasHint) return true
  const staleHint =
    state.hasHint && state.authChecked && !state.isSessionFree && !realUser
  return staleHint ? false : null
}

/** Rejection for an anonymous session on a malformed or account-only route. */
export const anonymousGateResponse = (
  pathname: string,
  method: string
): Response | null => {
  if (normalizeRoutePath(pathname) === null) {
    return createMalformedPathResponse()
  }
  if (isAccountOnlyRoute(pathname, method)) return createAccountOnlyResponse()
  return null
}

/** The denied rate-limit result of the request, or `null` when it may go on. */
export const rateLimitDenial = async (request: Request, pathname: string) => {
  const rateLimit = resolveRateLimit(
    pathname,
    getClientIp(request),
    request.method
  )
  if (!rateLimit) return null
  const result =
    rateLimit.store === 'memory'
      ? enforceMemoryRateLimit(rateLimit.keys, rateLimit.limit)
      : await enforceRateLimit(rateLimit.keys, rateLimit.limit)
  return result.allowed ? null : result
}

/** Logs one structured line per request. */
export const logRequest = (
  context: Pick<APIContext, 'request' | 'url' | 'locals'>,
  response: unknown,
  requestId: string,
  startedAt: number
): void => {
  const status = response instanceof Response ? response.status : 'unknown'
  logger.info(
    {
      requestId,
      method: context.request.method,
      route: context.url.pathname,
      status,
      durationMs: Date.now() - startedAt,
      actor: context.locals.user ? 'user' : 'anonymous',
    },
    'request'
  )
}

/** Copies the signed-in user's look (theme, avatar, settings) into locals. */
export const applyUserLook = async (
  locals: App.Locals,
  userId: string
): Promise<void> => {
  const look = await userAppearanceService.getLook(userId)
  locals.themeCss = look.themeCss
  locals.themeMode = look.themeMode
  locals.avatar = look.avatar
  locals.accountSettings = look.account
}
