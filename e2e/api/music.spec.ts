/**
 * E2E: `GET /api/music` envelope sanity (second domain).
 *
 * @module e2e/api/music
 */
import { test } from '@playwright/test'
import { expectPaginatedEnvelope } from '../helpers/paginated-envelope'

test.describe('GET /api/music', () => {
  test('returns a valid paginated envelope', async ({ request }) => {
    await expectPaginatedEnvelope(request, '/api/music')
  })
})
