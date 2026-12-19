/**
 * Documented health endpoints.
 *
 * @module pages/_docs-registry/system
 */
import { defineEndpoint } from './define'

export const systemEndpoints = [
  defineEndpoint({
    group: 'Health',
    path: '/health',
    summary: 'Answers while the server is up.',
    request: null,
    descriptions: {},
    example: { path: {}, query: {} },
    cache: 'none',
    route: () => import('@/pages/api/health'),
    fixture: { data: { status: 'ok' }, status: 200, meta: {} },
  }),
]
