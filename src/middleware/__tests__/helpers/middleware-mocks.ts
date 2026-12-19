/**
 * Test helper: module stubs the request middleware tests share.
 *
 * @module middleware/__tests__/helpers/middleware-mocks
 */
import { vi } from 'vitest'

/** `astro:middleware` stub: `defineMiddleware` returns the handler untouched. */
export const astroMiddlewareMock = () => ({
  defineMiddleware: (fn: unknown) => fn,
})

/** `@lib/monitoring/sentry` stub. */
export const sentryMock = () => ({ initAstroSentry: vi.fn() })

/** `@config/env` stub with everything the middleware chain reads. */
export const middlewareEnvMock = () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
  },
})
