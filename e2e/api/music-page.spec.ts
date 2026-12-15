/**
 * E2E API tests for the song page URL: `/music/:id` is not canonical.
 *
 * @module e2e/api/music-page
 * @remarks
 * Asserts the 301s over HTTP (no browser) against the seeded song: the bare id
 * and a stale slug redirect to `/music/:id/:slug`, which renders.
 */
import { expect, test } from '@playwright/test'
import { SEED_MUSIC } from '../fixtures/seed-data'

const { id } = SEED_MUSIC[0]
const canonical = `/music/${id}/e2e-seed-song`
const html = { accept: 'text/html' }
const get = (
  request: import('@playwright/test').APIRequestContext,
  path: string
) => request.get(path, { headers: html, maxRedirects: 0 })

test.describe('GET /music/:id', () => {
  test('301s the bare id to the canonical slug URL', async ({ request }) => {
    const res = await get(request, `/music/${id}`)
    expect(res.status()).toBe(301)
    expect(res.headers().location).toBe(canonical)
  })

  test('301s a stale slug to the canonical slug URL', async ({ request }) => {
    const res = await get(request, `/music/${id}/old-title`)
    expect(res.status()).toBe(301)
    expect(res.headers().location).toBe(canonical)
  })

  test('renders the canonical URL', async ({ request }) => {
    expect((await get(request, canonical)).status()).toBe(200)
  })
})
