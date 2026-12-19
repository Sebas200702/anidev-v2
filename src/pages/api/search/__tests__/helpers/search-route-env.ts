/**
 * Registers the module mocks of the `GET /api/search` tests and builds their request caller. Load it with
 * `await vi.hoisted(() => import(...))` before importing the route.
 *
 * @module pages/api/search/__tests__/helpers/search-route-env
 */
import { vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

/** The `catalogSearchService.search` spy behind the mocked service. */
export const search = vi.fn()

vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))

/** Binds a route handler into a `(queryString) => Response` caller. */
export const searchCaller =
  <R>(handler: (ctx: never) => R) =>
  (qs: string): R =>
    handler({
      request: new Request(`http://localhost/api/search${qs}`),
      params: {},
      locals: {},
    } as never)
