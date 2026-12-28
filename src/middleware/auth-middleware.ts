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
 * @see {@link module:lib/auth/server} for the Better Auth server instance
 */
import { defineMiddleware } from 'astro:middleware'
import type { MiddlewareHandler } from 'astro'
import { isPublicRoute } from '@config/public-routes'
import { resolveAuthActor } from '@auth/middleware'
import { isRealUser } from '@auth/utils/is-real-user'
import { createRateLimitedResponse } from '@middleware/rate-limit'
import { isHidden } from '@news/middleware/editor-gate'
import { applyHtmlCache, isCacheableHtmlRequest } from '@middleware/html-cache'
import { config } from '@config/index'
import { localizeResponse, readLocale } from '@middleware/locale'
import { applyServerTiming } from '@middleware/request-timing'
import { applySecurityHeaders } from '@middleware/security-headers'
import {
  buildSessionHintCookie,
  clearSession,
  hasAuthCookie,
  hasSessionHintCookie,
} from '@middleware/session-cookies'
import { initAstroSentry } from '@lib/monitoring/sentry'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import {
  SESSION_FREE_PREFIXES,
  anonymousGateResponse,
  applyUserLook,
  logRequest,
  appendSetCookie,
  rateLimitDenial,
  resolveRequestId,
  sessionHintToSet,
} from './request-guards'

// At load: `@sentry/astro` only covers page renders (no-op without SENTRY_DSN).
initAstroSentry()

/**
 * Populates `locals.user` and `locals.session` from auth cookies when present.
 *
 * Runs on every Astro request. Skips auth resolution for login/register paths
 * and without session cookies. Protected routes clear locals without a user.
 *
 * @param context - Context of the current request (`url`, `request`, `locals`).
 * @param next - Continues the middleware chain and route handling.
 * @returns The downstream middleware or route `Response` from `next()`.
 *
 * @throws May propagate errors from {@link resolveAuthActor}; network and
 * database errors are not swallowed here.
 * @see {@link isPublicRoute} for protected vs public path classification
 */
const handleRequest: MiddlewareHandler = async (context, next) => {
  const { locale, pathname, proceed } = readLocale(context, next)
  const requestId = resolveRequestId(
    context.request.headers.get('x-request-id')
  )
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
    const hint = sessionHintToSet(response, pathname, context.locals.user, {
      hasHint,
      authChecked,
      isSessionFree,
    })
    if (hint === null) return response
    const secure = context.url.protocol === 'https:'
    return appendSetCookie(response, buildSessionHintCookie(hint, secure))
  }

  const finish = <T>(response: T): T => {
    logRequest(context, response, requestId, startedAt)
    if (isHidden(response)) return response
    const hinted = applySessionHint(response)
    const cached = applyHtmlCache(hinted, {
      method: context.request.method,
      pathname,
      hasAuthCookie: hasCookie,
      cookieHeader,
    })
    const timed = applyServerTiming(cached, pathname)
    const secured = applySecurityHeaders(timed, requestId)
    return localizeResponse(secured, locale, config.baseUrl)
  }

  const denied = await rateLimitDenial(context.request, pathname)
  if (denied) return finish(createRateLimitedResponse(denied.retryAfter))

  const isSignIn =
    pathname.startsWith('/api/auth/login') ||
    pathname.startsWith('/api/auth/register')
  if (isSignIn || isSessionFree) {
    clearSession(context.locals)
    return finish(await proceed())
  }

  authChecked = true
  if (!hasCookie) {
    clearSession(context.locals)
    return finish(await proceed())
  }

  const actor = await resolveAuthActor(context.request.headers)
  context.locals.user = actor.user
  context.locals.session = actor.session

  if (!actor.user && !isPublicRoute(pathname)) {
    clearSession(context.locals)
  }
  if (actor.user && !isRealUser(actor.user)) {
    const rejection = anonymousGateResponse(pathname, context.request.method)
    if (rejection) return finish(rejection)
  }
  // Anonymous sessions keep their preferences on the device: no look lookup.
  if (actor.user && isRealUser(actor.user) && !pathname.startsWith('/api/')) {
    await applyUserLook(context.locals, actor.user.id)
  }

  return finish(await proceed())
}

export const onRequest = defineMiddleware((context, next) =>
  runWithRequestTiming(() => handleRequest(context, next))
)

/** Legacy alias for {@link onRequest}; new code should import that one. */
export const requestSessionMiddleware = onRequest
