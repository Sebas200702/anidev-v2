/**
 * E2E tests for the composed, indexable search page (`/search/…`).
 *
 * @module e2e/api/search-page
 * @remarks
 * Asserts over HTTP (no browser): canonical 301s from the legacy query-string
 * contract and from non-canonical spellings, real 404s for invalid or unknown
 * paths, and the robots/canonical/pagination head tags. Uses the seeded genre
 * and anime title so it runs on a fresh CI database.
 */
import { expect, test } from '@playwright/test'
import { SEED_ANIME_QUERY, SEED_GENRE_NAME } from '../fixtures/seed-data'

const html = { accept: 'text/html' }
const genreSlug = SEED_GENRE_NAME.toLowerCase()
const querySlug = SEED_ANIME_QUERY.toLowerCase().replaceAll(' ', '-')

const get = (
  request: import('@playwright/test').APIRequestContext,
  path: string
) => request.get(path, { headers: html, maxRedirects: 0 })

test.describe('search page URLs', () => {
  test('301s the legacy query-string contract to the composed path', async ({
    request,
  }) => {
    const res = await get(
      request,
      `/search?query=${encodeURIComponent(SEED_ANIME_QUERY)}&genre=${SEED_GENRE_NAME}`
    )
    expect(res.status()).toBe(301)
    expect(res.headers().location).toContain(
      `/search/anime/q-${querySlug}/genre-${genreSlug}`
    )
  })

  test('301s non-canonical order and default page to the canonical path', async ({
    request,
  }) => {
    const res = await get(
      request,
      `/search/anime/page-1/genre-${genreSlug}/q-${querySlug}`
    )
    expect(res.status()).toBe(301)
    expect(res.headers().location).toContain(
      `/search/anime/q-${querySlug}/genre-${genreSlug}`
    )
  })

  test.describe('404s', () => {
    for (const path of [
      '/search/podcasts/q-x',
      '/search/anime/mood-sad',
      '/search/anime/genre-this-genre-does-not-exist',
      '/search/anime/page-0',
      '/search/manga/q-x/genre-this-genre-does-not-exist',
    ]) {
      test(path, async ({ request }) => {
        expect((await get(request, path)).status()).toBe(404)
      })
    }
  })
})

test.describe('search page head', () => {
  test('a genre page with results is indexable and canonical', async ({
    request,
  }) => {
    const res = await get(request, `/search/anime/genre-${genreSlug}`)
    expect(res.status()).toBe(200)
    const body = await res.text()
    expect(body).not.toContain('name="robots"')
    expect(body).toMatch(
      new RegExp(`rel="canonical" href="[^"]+/search/anime/genre-${genreSlug}"`)
    )
  })

  test('a page with no results is noindex,follow', async ({ request }) => {
    const res = await get(request, '/search/anime/q-zzzqxjv')
    expect(res.status()).toBe(200)
    expect(await res.text()).toContain('content="noindex, follow"')
  })

  test('a free-text search becomes indexable once it has run twice', async ({
    request,
  }) => {
    const path = `/search/anime/q-${querySlug}`
    await get(request, path)
    await get(request, path)
    const body = await (await get(request, path)).text()
    expect(body).not.toContain('noindex')
  })

  test('the sitemap lists composed genre URLs, never the query string', async ({
    request,
  }) => {
    const res = await request.get('/sitemaps/genres-1.xml')
    expect(res.status()).toBe(200)
    const body = await res.text()
    expect(body).toContain(`/search/anime/genre-${genreSlug}`)
    expect(body).not.toContain('/search?')
  })
})
