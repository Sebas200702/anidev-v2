/**
 * @file Sentry (Rustrak) client bootstrap for the Astro integration.
 *
 * @remarks
 * Auto-discovered by `@sentry/astro` (`sentryAstro` integration looks for
 * `sentry.client.config.ts` at the project root) and injected as a browser
 * script only when `PUBLIC_SENTRY_DSN` is set (gated in `astro.config.mjs`).
 * Leaves `tracesSampleRate` at `0` so the bundle only captures errors — no
 * browser tracing, replay, or profiling.
 *
 * Reads the DSN from `PUBLIC_SENTRY_DSN` (Vite only exposes `PUBLIC_`-prefixed
 * variables to the browser bundle) and no-ops entirely when it is unset, so the
 * injected script adds no capture overhead in environments without browser
 * monitoring.
 *
 * This file must NOT import `@config/env` — that module runs eager Zod
 * validation for server variables and would crash inside the browser bundle.
 *
 * @see {@link module:lib/monitoring/sentry} for the server-side bootstrap
 */
import * as Sentry from '@sentry/astro'
import { RESTRICTIVE_DATA_COLLECTION } from '@lib/monitoring/data-collection'

const SENSITIVE_QUERY_PARAMS = /([?&])(token|code|state|key|email)=[^&#]*/gi

const stripSensitiveQuery = (value: string) =>
  value.replace(SENSITIVE_QUERY_PARAMS, '$1$2=[redacted]')

const dsn = (import.meta.env.PUBLIC_SENTRY_DSN as string | undefined)?.trim()

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0,
    dataCollection: { ...RESTRICTIVE_DATA_COLLECTION, cookies: false },
    beforeBreadcrumb: (breadcrumb) => {
      if (breadcrumb.data) breadcrumb.data = {}
      if (breadcrumb.message)
        breadcrumb.message = stripSensitiveQuery(breadcrumb.message)
      return breadcrumb
    },
    beforeSend: (event) => {
      const { request } = event
      if (request) {
        if (request.url) request.url = request.url.split(/[?#]/, 1)[0]
        delete request.query_string
        delete request.cookies
        delete request.data
      }
      if (event.user) delete event.user.email
      if (event.user) delete event.user.ip_address
      return event
    },
  })
}
