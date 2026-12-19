/**
 * Shared assertions for paginated list endpoints.
 *
 * @module e2e/helpers/paginated-envelope
 */
import { expect, type APIRequestContext } from '@playwright/test'

/**
 * Requests page 1 (limit 5) of a list endpoint and asserts the paginated
 * envelope: 200, a `data` array, `meta.page` 1 and a numeric `meta.total`.
 *
 * @returns The parsed response body, for endpoint-specific assertions.
 */
export const expectPaginatedEnvelope = async (
  request: APIRequestContext,
  path: string
) => {
  const res = await request.get(`${path}?page=1&limit=5`)
  expect(res.status()).toBe(200)

  const body = await res.json()
  expect(Array.isArray(body.data)).toBe(true)
  expect(body.meta.page).toBe(1)
  expect(typeof body.meta.total).toBe('number')
  return body
}
