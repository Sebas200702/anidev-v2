/**
 * E2E: `GET /search` entry points of the results page over the real stack.
 *
 * @module e2e/api/search
 * @remarks
 * The genre-pill and nav links promise this route (they follow the 301 to the
 * composed path): a genre-exclusive seed row must be found, an unknown genre
 * is a 404 so crawlers cannot mint junk URLs, and an out-of-range page is a
 * 404 too. Redirect and head behavior live in `search-page.spec.ts`.
 */
import { expect, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID, SEED_GENRE_NAME } from '../fixtures/seed-data'

test.describe('GET /search', () => {
  test('finds the genre-exclusive seed row', async ({ request }) => {
    const res = await request.get(
      `/search?genre=${encodeURIComponent(SEED_GENRE_NAME)}`
    )
    expect(res.status()).toBe(200)
    const html = await res.text()
    expect(html).toContain(String(SEED_ANIME_MAL_ID))
  })

  test('unknown genre is a 404, not an empty page', async ({ request }) => {
    const res = await request.get('/search?genre=No-Such-Genre-Xyz')
    expect(res.status()).toBe(404)
  })

  test('rejects a page over the bound with 404', async ({ request }) => {
    const res = await request.get('/search/anime/page-10001')
    expect(res.status()).toBe(404)
  })

  test('renders exactly one h1', async ({ request }) => {
    const res = await request.get('/search')
    expect(res.status()).toBe(200)
    const html = await res.text()
    expect(html.match(/<h1[ >]/g)?.length ?? 0).toBe(1)
  })
})
