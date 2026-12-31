/**
 * Playwright E2E configuration.
 *
 * @remarks
 * Runs the **real self-host artifact** — the Bun server emitted by
 * `astro build` (`server/astro-entry.ts` as the adapter entrypoint, see
 * `astro.config.mjs`), started with `bun run dist/server/entry.mjs`, the same
 * output Docker/CI deploy — not `astro preview`.
 *
 * The server boots against a real Postgres + Dragonfly stack (docker-compose
 * locally, service containers in CI). The harness pins **host-reachable**
 * connection URLs: `DATABASE_URL` is inherited from the environment (the local
 * `.env` already uses `localhost:5432`, CI sets its own), while `REDIS_URL` is
 * pinned to the published `127.0.0.1:6379` port — the ambient `.env` value
 * (`redis://dragonfly:6379`) is a Docker-network hostname that does not resolve
 * for a server running on the host. Override either with `E2E_DATABASE_URL` /
 * `E2E_REDIS_URL`. The harness also pins the adapter, host/port, base URL, auth
 * secret, and log level.
 *
 * Readiness is gated on `GET /api/health/readiness` (probes DB + cache), so the
 * suite starts only once dependencies are actually reachable.
 *
 * @see e2e/README.md
 */
import { defineConfig, devices } from '@playwright/test'

const HOST = '127.0.0.1'
// Dedicated E2E port (not Astro's default 4321) so the harness never collides
// with — or reuses — a developer's running dev/preview server.
const PORT = 4331
// `E2E_LIVE_BASE_URL` points the suite at an already running server (with a
// real provider service behind it) instead of booting the built artifact; only
// the `*-live.spec.ts` specs are meant for that mode.
const liveBaseURL = process.env.E2E_LIVE_BASE_URL
const baseURL = liveBaseURL ?? `http://${HOST}:${PORT}`
const isCI = !!process.env.CI

// Host-reachable connection URLs for the spawned server. DATABASE_URL is inherited
// (local `.env` uses localhost; CI sets its own). REDIS_URL must NOT inherit the
// `.env` value `redis://dragonfly:6379` — that Docker-network hostname is
// unresolvable on the host; the published port is 127.0.0.1:6379. IPv4 is explicit
// (not `localhost`) because on CI runners `localhost` can resolve to IPv6 `::1`,
// which the service container's IPv4-only port map refuses.
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL
const REDIS_URL = process.env.E2E_REDIS_URL ?? 'redis://127.0.0.1:6379'

export default defineConfig({
  testDir: 'e2e',
  // Serially warm the freshly-built server (lazy chunks, query plans, DB pool)
  // after `webServer` is ready but before the parallel suite, eliminating
  // cold-start 500 races. @see e2e/global-setup.ts
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Measured on the 4-vCPU runner: 6 is the fastest, 8 starts failing tests.
  workers: isCI ? 6 : undefined,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL,
    trace: 'on-first-retry',
    // Synthetic API client: send no `Origin` / `Sec-Fetch-Site` headers.
    // `Sec-Fetch-Site` is a forbidden header name that only the browser may
    // set per request — forcing it here breaks every subresource load with
    // ERR_INVALID_ARGUMENT. Astro 7's `checkOrigin` lets these requests
    // through: JSON bodies pass via the content-type rule and bodyless
    // DELETEs pass with no Origin present.
    extraHTTPHeaders: { accept: 'application/json' },
  },

  projects: [
    {
      name: 'api',
      testDir: 'e2e/api',
      use: {},
    },
    {
      name: 'ui',
      testDir: 'e2e/ui',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: liveBaseURL
    ? undefined
    : {
        // Local: build the Bun artifact then serve it (reused across runs). CI builds
        // in a dedicated step, so it only serves. Env below is injected by Playwright
        // (cross-platform), so no inline shell env vars are needed.
        command: isCI
          ? 'bun run dist/server/entry.mjs'
          : 'bun run build && bun run dist/server/entry.mjs',
        url: `${baseURL}/api/health/readiness`,
        timeout: 180_000,
        reuseExistingServer: !isCI,
        stdout: 'pipe',
        stderr: 'pipe',
        env: {
          // Never bake a DSN into the e2e build: the browser SDK would phone home
          // (localhost:8080 here) and pollute the console-error assertions.
          PUBLIC_SENTRY_DSN: '',
          HOST,
          PORT: String(PORT),
          APP_BASE_URL: baseURL,
          ...(DATABASE_URL ? { DATABASE_URL } : {}),
          REDIS_URL,
          BETTER_AUTH_SECRET:
            process.env.BETTER_AUTH_SECRET ??
            'e2e-secret-e2e-secret-e2e-secret-e2e!!',
          LOG_LEVEL: 'warn',
        },
      },
})
