/**
 * @module middleware/auth-middleware
 *
 * Astro middleware that resolves Better Auth session state on every incoming
 * request and populates `App.Locals` with `user` and `session` before route
 * handlers run. Invalid sessions on protected routes are cleared, not rejected.
 *
 * @remarks
 * Login/register paths and requests without auth cookies get anonymous locals;
 * failed resolution on a protected route clears them. Each request runs inside a
 * request-timing context that feeds the `Server-Timing` response header.
 * @see {@link module:config/public-routes} for routes that skip session enforcement
 * @see {@link module:types/env.d} for `App.Locals` typing
 * @see {@link module:lib/auth/server} for the Better Auth server instance
 * @see {@link module:lib/monitoring/sentry.initAstroSentry} for the monitoring bootstrap
 */
import { defineMiddleware } from 'astro:middleware'
import type { MiddlewareHandler } from 'astro'
import { isPublicRoute } from '@config/public-routes'
import { resolveAuthActor } from '@auth/middleware'
import { isRealUser } from '@auth/utils/is-real-user'
import {
  createAccountOnlyResponse,
  createMalformedPathResponse,
  isAccountOnlyRoute,
  normalizeRoutePath,
} from '@middleware/anonymous-gate'
import {
  ANONYMOUS_SIGN_IN_PATH,
  createRateLimitedResponse,
  enforceMemoryRateLimit,
  enforceRateLimit,
  getClientIp,
  resolveRateLimit,
} from '@middleware/rate-limit'
import { applyHtmlCache, isCacheableHtmlRequest } from '@middleware/html-cache'
import { applyServerTiming } from '@middleware/request-timing'
import { applySecurityHeaders } from '@middleware/security-headers'
import {
  buildSessionHintCookie,
  clearSession,
  clearsSessionCookie,
  hasAuthCookie,
  hasSessionHintCookie,
  setsSessionCookie,
} from '@middleware/session-cookies'
import { initAstroSentry } from '@lib/monitoring/sentry'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { userAppearanceService } from '@user/services/user-appearance'
import { logger } from '@utils/logger-util'

// Init at load: `@sentry/astro` only injects its server config on page renders,
// so API-first traffic would otherwise never wire the pino bridge (no-op
// without SENTRY_DSN).
initAstroSentry()

/** Accepted inbound `x-request-id`; anything else is replaced (log injection). */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/

/** Paths that never need a session, so no auth lookup is spent on them. */
const SESSION_FREE_PREFIXES = ['/media/', '/og/', '/api/health', '/showcase']

const appendSetCookie = <T>(response: T, cookie: string): T => {
  if (!(response instanceof Response)) return response
  const headers = new Headers(response.headers)
  headers.append('Set-Cookie', cookie)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  }) as T
}

/**
 * Populates `locals.user` and `locals.session` from auth cookies when present.
 *
 * Runs on every Astro request. Skips auth resolution for login/register paths
 * and when no session cookies are sent. On protected routes, clears locals when
 * resolution yields no user.
 *
 * @param context - Astro middleware context for the current request, including
 * `url`, `request`, and `locals`.
 * @param next - Continues the middleware chain and route handling.
 * @returns The downstream middleware or route `Response` from `next()`.
 *
 * @throws May propagate errors from {@link resolveAuthActor} when the auth
 * service fails unexpectedly; network and database errors are not swallowed here.
 *
 * @see {@link requestSessionMiddleware} legacy alias
 * @see {@link isPublicRoute} for protected vs public path classification
 */
const handleRequest: MiddlewareHandler = async (context, next) => {
  const { pathname } = context.url
  const incomingRequestId = context.request.headers.get('x-request-id')
  const requestId =
    incomingRequestId && REQUEST_ID_PATTERN.test(incomingRequestId)
      ? incomingRequestId
      : crypto.randomUUID()
  context.locals.requestId = requestId
  const startedAt = Date.now()
  const cookieHeader = context.request.headers.get('cookie')
  const hasCookie = hasAuthCookie(cookieHeader)
  const hasHint = hasSessionHintCookie(cookieHeader)
  const isCacheableHtml =
    context.request.method === 'GET' &&
    isCacheableHtmlRequest(pathname, cookieHeader)
  const isSessionFree =
    SESSION_FREE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    isCacheableHtml
  let authChecked = false

  const applySessionHint = <T>(response: T): T => {
    if (!(response instanceof Response) || isCacheableHtml) return response
    const secure = context.url.protocol === 'https:'
    const setsNewSession = setsSessionCookie(response.headers)
    // The hint means "has an account": the anonymous endpoint's session is a
    // visitor, so it gets none (a later sign-in sets it).
    if (setsNewSession && pathname.startsWith(ANONYMOUS_SIGN_IN_PATH)) {
      return response
    }
    if (setsNewSession) {
      return appendSetCookie(response, buildSessionHintCookie(true, secure))
    }
    if (clearsSessionCookie(response.headers)) {
      return appendSetCookie(response, buildSessionHintCookie(false, secure))
    }
    if (isRealUser(context.locals.user) && !hasHint) {
      return appendSetCookie(response, buildSessionHintCookie(true, secure))
    }
    if (
      hasHint &&
      authChecked &&
      !isSessionFree &&
      !isRealUser(context.locals.user)
    ) {
      return appendSetCookie(response, buildSessionHintCookie(false, secure))
    }
    return response
  }

  const finish = <T>(response: T): T => {
    const status = response instanceof Response ? response.status : 'unknown'
    logger.info(
      {
        requestId,
        method: context.request.method,
        route: pathname,
        status,
        durationMs: Date.now() - startedAt,
        actor: context.locals.user ? 'user' : 'anonymous',
      },
      'request'
    )
    const hinted = applySessionHint(response)
    const cached = applyHtmlCache(hinted, {
      method: context.request.method,
      pathname,
      hasAuthCookie: hasCookie,
      cookieHeader,
    })
    return applySecurityHeaders(applyServerTiming(cached, pathname), requestId)
  }

  const rateLimit = resolveRateLimit(
    pathname,
    getClientIp(context.request),
    context.request.method
  )
  if (rateLimit) {
    const result =
      rateLimit.store === 'memory'
        ? enforceMemoryRateLimit(rateLimit.keys, rateLimit.limit)
        : await enforceRateLimit(rateLimit.keys, rateLimit.limit)
    if (!result.allowed) {
      return finish(createRateLimitedResponse(result.retryAfter))
    }
  }

  if (
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/register')
  ) {
    clearSession(context.locals)
    return finish(await next())
  }

  if (isSessionFree) {
    clearSession(context.locals)
    return finish(await next())
  }

  authChecked = true
  if (!hasCookie) {
    clearSession(context.locals)
    return finish(await next())
  }

  const actor = await resolveAuthActor(context.request.headers)
  context.locals.user = actor.user
  context.locals.session = actor.session

  if (!actor.user && !isPublicRoute(pathname)) {
    clearSession(context.locals)
  }
  if (actor.user && !isRealUser(actor.user)) {
    if (normalizeRoutePath(pathname) === null) {
      return finish(createMalformedPathResponse())
    }
    if (isAccountOnlyRoute(pathname, context.request.method)) {
      return finish(createAccountOnlyResponse())
    }
  }
  // Anonymous sessions keep their preferences on the device: no look lookup.
  if (actor.user && isRealUser(actor.user) && !pathname.startsWith('/api/')) {
    const look = await userAppearanceService.getLook(actor.user.id)
    context.locals.themeCss = look.themeCss
    context.locals.themeMode = look.themeMode
    context.locals.avatar = look.avatar
    context.locals.accountSettings = look.account
  }

  return finish(await next())
}

export const onRequest = defineMiddleware((context, next) =>
  runWithRequestTiming(() => handleRequest(context, next))
)

/** Legacy alias for {@link onRequest}; new code should import that one. */
export const requestSessionMiddleware = onRequest
