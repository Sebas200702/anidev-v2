# Monitoring strategy (Sentry/Rustrak) — error-only

## Capture policy

- Server: every handled error class is captured via `mapErrorToHttp` →
  `captureError`: 4xx at `warning`, 5xx at `error`. Alerts fire on `error`
  only (see `docs/alerts.md`).
- Browser: `tracesSampleRate: 0`, no replay — errors and unhandled
  rejections only, when `PUBLIC_SENTRY_DSN` is set.

## `PUBLIC_SENTRY_DSN` is the on/off switch

- Set → browser error capture active.
- Unset → the injected init script no-ops (`if (dsn)` guard in
  `sentry.client.config.ts`); zero capture overhead, SDK bytes still ship
  (decision below).

## Gzip cost (2026-10-15, `client-budget.json`)

- Total client JS with DSN baked in (local `.env` build): **111,884 B gzip**.
- Sentry browser chunks (`client.*` + `page.*`): **≈104,840 B (~94%)**.
- App code (ClientRouter transitions + showcase controls + inlined
  controllers): the remaining ~7 KB.
- Without `PUBLIC_SENTRY_DSN` at build time (CI/prod default), the integration
  skips client injection: `page.*` ships ~empty and the total is ≈67 KB.
  Totals legitimately vary by build environment — the `client-budget.mjs` gate
  enforces a no-React-chunks invariant plus an absolute 150 KB ceiling instead
  of exact-total matching.
- Production enables browser capture by passing
  `--build-arg PUBLIC_SENTRY_DSN=…` to the Docker build (empty by default).

## Decision: keep shipping the SDK chunk with unset DSN

Defer/lazy-init was evaluated: `@sentry/astro` injects its loader
unconditionally at build time, and gating it would mean custom script
injection outside the integration — complexity without payoff while the app
ships zero framework JS of its own. The `client-budget.mjs` CI check caps
total growth at +5%; if app JS ever approaches SDK size, revisit (lazy-init
or dropping the browser SDK and keeping server-only capture).

`sendDefaultPii: false` + `beforeSend` scrub (`scrubEvent`) apply on both
runtimes; Pino `pinoIntegration` bridges server logs.

## CSP warnings with `connect-src 'none'` come from Cloudflare

The browser console sometimes shows `(Report-Only policy) … connect-src 'none'`
for same-origin requests such as `/api/stream/*` segments. That policy is not
ours: `src/config/csp-sources.ts` allows `connect-src 'self'`.

Cloudflare's client-side security (Page Shield, continuous script monitoring)
adds its own report-only header to a sample of page loads:

```
Content-Security-Policy-Report-Only: script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; report-uri https://csp-reporting.cloudflare.com/cdn-cgi/script_monitor/report?…
```

- It blocks nothing. `'none'` makes the browser report every connection, so
  Cloudflare can inventory them.
- Do not edit `connect-src` for it: the browser evaluates each policy on its
  own, so the warnings would stay.
- Only the Cloudflare dashboard can turn it off (zone → Security), which also
  drops the script inventory and its alerts.
- Tell the policies apart by `report-uri`: ours is `/api/csp-report`.
