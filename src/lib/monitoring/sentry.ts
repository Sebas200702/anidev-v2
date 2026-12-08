/**
 * @module lib/monitoring/sentry
 *
 * Error monitoring initialization and React error-boundary wiring for server
 * (Node), Astro, and client React runtimes, pointed at a self-hosted
 * Sentry-compatible backend (Rustrak). Centralizes DSN, environment tagging,
 * and trace sampling so observability stays consistent across surfaces.
 *
 * @remarks
 * Monitoring is disabled when `SENTRY_DSN` is absent — all exported functions
 * become no-ops or pass-through wrappers, and none throw in runtime even when
 * the backend is unreachable. `tracesSampleRate` is fixed at `0.1` for cost
 * control; adjust here for higher fidelity in staging.
 *
 * When enabled, `enableLogs: true` plus the `pinoIntegration` bridge forward
 * the application's Pino logs ({@link module:shared/utils/logger-util}) to the
 * backend as first-class log events, so Rustrak stores them alongside errors.
 *
 * @see {@link module:config/env} for `SENTRY_DSN` and `NODE_ENV`
 * @see {@link module:lib/monitoring} for the re-export barrel
 * @see {@link initServerSentry} for Node bootstrap
 * @see {@link initAstroSentry} for Astro integration bootstrap
 * @see {@link wrapReactComponentWithSentry} for client island protection
 */
import * as SentryNode from '@sentry/node'
import * as SentryAstro from '@sentry/astro'
import * as SentryReact from '@sentry/react'
import { env } from '@config/env'

/** Whether Sentry is configured for the current process. */
const isEnabled = !!env.SENTRY_DSN

/**
 * Guards against double-initializing the Astro SDK. Both the session middleware
 * and `@sentry/astro`'s page-ssr injection call {@link initAstroSentry}; the flag
 * makes repeat calls no-ops.
 */
let hasInitialized = false

/**
 * Initializes Sentry for Node/server-side error and trace reporting.
 *
 * @returns `void`. Side effect: registers Sentry Node SDK when enabled.
 *
 * @throws Does not throw when DSN is missing. May throw if Sentry Node `init`
 * receives invalid configuration (unlikely with validated env).
 *
 * @remarks
 * Call once during server/bootstrap entry (API workers, scripts). No-op when
 * `SENTRY_DSN` is unset.
 *
 * @example
 * ```typescript
 * import { initServerSentry } from '@lib/monitoring/sentry'
 *
 * initServerSentry()
 * ```
 *
 * @see {@link initAstroSentry} for Astro-specific SDK
 */
const SENSITIVE_KEYS = new Set([
  'email',
  'password',
  'token',
  'cookie',
  'authorization',
  'set-cookie',
])

const REDACTED = '[redacted]'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isSensitiveKey = (key: string) => SENSITIVE_KEYS.has(key.toLowerCase())

/** Redacts sensitive keys of a flat record, keeping the rest. */
const redactSensitiveKeys = (record: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key,
      isSensitiveKey(key) ? REDACTED : value,
    ])
  )

/** Drops the query string and fragment of a URL-like string. */
export const stripQueryString = (url: string) => url.split(/[?#]/, 1)[0]

const scrubRequest = (request: Record<string, unknown>) => {
  if (isRecord(request.headers))
    request.headers = redactSensitiveKeys(request.headers)
  if (typeof request.cookies === 'string') request.cookies = REDACTED
  else if (isRecord(request.cookies))
    request.cookies = Object.fromEntries(
      Object.keys(request.cookies).map((name) => [name, REDACTED])
    )
  if (request.data !== undefined) request.data = REDACTED
  if (request.query_string !== undefined) request.query_string = REDACTED
  if (typeof request.url === 'string')
    request.url = stripQueryString(request.url)
}

const scrubBreadcrumbs = (breadcrumbs: unknown[]) =>
  breadcrumbs.map((crumb) => {
    if (!isRecord(crumb)) return crumb
    const { data, ...rest } = crumb
    const scrubbed: Record<string, unknown> = { ...rest }
    if (typeof rest.message === 'string')
      scrubbed.message = stripQueryString(rest.message)
    if (data !== undefined) scrubbed.data = REDACTED
    return scrubbed
  })

/**
 * Scrubs PII from a Sentry event before it leaves the process.
 *
 * @param event - Outgoing Sentry event
 * @returns The event with request cookies/body/query, user email and IP,
 * breadcrumbs, and `extra` redacted
 */
export const scrubEvent = <T>(event: T): T => {
  const record = event as Record<string, unknown>
  if (isRecord(record.request)) scrubRequest(record.request)
  if (isRecord(record.user)) {
    const { email: _email, ip_address: _ip, ...rest } = record.user
    record.user = rest
  }
  if (Array.isArray(record.breadcrumbs))
    record.breadcrumbs = scrubBreadcrumbs(record.breadcrumbs)
  if (isRecord(record.extra)) record.extra = redactAllValues(record.extra)
  return event
}

const redactAllValues = (record: Record<string, unknown>) =>
  Object.fromEntries(Object.keys(record).map((key) => [key, REDACTED]))

/**
 * Scrubs structured logs forwarded by the pino bridge.
 *
 * @param log - Outgoing Sentry log with free-form `attributes`
 * @returns The log with sensitive attribute values redacted
 */
export const scrubLog = <T>(log: T): T => {
  const record = log as Record<string, unknown>
  if (isRecord(record.attributes))
    record.attributes = redactSensitiveKeys(record.attributes)
  return log
}

export const initServerSentry = () => {
  if (!isEnabled) return

  SentryNode.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 0.1,
    enableLogs: true,
    sendDefaultPii: false,
    beforeSend: (event) => scrubEvent(event),
    beforeSendLog: (log) => scrubLog(log),
    integrations: [SentryNode.pinoIntegration()],
  })
}

/**
 * Initializes Sentry for the Astro integration (SSR + middleware spans).
 *
 * @returns `void`. Side effect: registers Sentry Astro SDK when enabled.
 *
 * @throws Does not throw when DSN is missing.
 *
 * @remarks
 * Invoke from Astro integration hook or server entry aligned with `@sentry/astro`
 * docs. No-op when monitoring disabled.
 *
 * @example
 * ```typescript
 * import { initAstroSentry } from '@lib/monitoring/sentry'
 *
 * initAstroSentry()
 * ```
 *
 * @see {@link initServerSentry} for non-Astro Node contexts
 */
export const initAstroSentry = () => {
  if (!isEnabled) return
  if (hasInitialized) return
  hasInitialized = true

  SentryAstro.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 0.1,
    enableLogs: true,
    sendDefaultPii: false,
    beforeSend: (event) => scrubEvent(event),
    beforeSendLog: (log) => scrubLog(log),
    integrations: [SentryAstro.pinoIntegration()],
  })
}

/**
 * Wraps a React component with a Sentry error boundary when monitoring is enabled.
 *
 * @typeParam T - React component type (props preserved loosely via Sentry HOC).
 * @param Component - React component constructor or function to protect.
 * @returns The Sentry-wrapped component when enabled; the original `Component`
 * reference unchanged when `SENTRY_DSN` is unset (no boundary overhead in dev).
 *
 * @throws Does not throw during wrap. Render errors inside the boundary are
 * captured by Sentry when enabled; `fallback` is `null` (blank UI on crash).
 *
 * @example
 * ```typescript
 * import { wrapReactComponentWithSentry } from '@lib/monitoring/sentry'
 * import { AnimePlayer } from './AnimePlayer'
 *
 * export default wrapReactComponentWithSentry(AnimePlayer)
 * ```
 *
 * @see {@link initAstroSentry} for SSR error capture
 */
export const wrapReactComponentWithSentry = <T>(Component: T): T => {
  if (!isEnabled) return Component

  // @ts-expect-error Sentry HOC typing does not preserve generic component props.
  return SentryReact.withErrorBoundary(Component, {
    fallback: null,
  })
}
