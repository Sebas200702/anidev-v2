/**
 * E2E API tests for the legacy entity paths that now 301 to the slug pages.
 *
 * @module e2e/api/legacy-entity-urls
 * @remarks
 * `/characters/:id` and `/people/:id` were emitted by older payloads and 404ed.
 * The assertions run over HTTP without following redirects.
 */
import { expect, test } from '@playwright/test'
import {
  SEED_CHARACTER_MAL_ID,
  SEED_PERSON_MAL_ID,
} from '../fixtures/seed-data'

const get = (
  request: import('@playwright/test').APIRequestContext,
  path: string
) => request.get(path, { headers: { accept: 'text/html' }, maxRedirects: 0 })

test.describe('legacy entity paths', () => {
  test('301s /characters/:id to the character page', async ({ request }) => {
    const res = await get(request, `/characters/${SEED_CHARACTER_MAL_ID}`)
    expect(res.status()).toBe(301)
    expect(res.headers().location).toMatch(
      new RegExp(`^/character/${SEED_CHARACTER_MAL_ID}/[^/]+$`)
    )
  })

  test('ignores a trailing slug and keeps the query string', async ({
    request,
  }) => {
    const res = await get(
      request,
      `/characters/${SEED_CHARACTER_MAL_ID}/anything?ref=x`
    )
    expect(res.status()).toBe(301)
    expect(res.headers().location).toMatch(
      new RegExp(`^/character/${SEED_CHARACTER_MAL_ID}/[^/?]+\\?ref=x$`)
    )
  })

  test('301s /people/:id to the staff page', async ({ request }) => {
    const res = await get(request, `/people/${SEED_PERSON_MAL_ID}`)
    expect(res.status()).toBe(301)
    expect(res.headers().location).toMatch(
      new RegExp(`^/staff/${SEED_PERSON_MAL_ID}/[^/]+$`)
    )
  })

  test('404s an unknown or invalid id', async ({ request }) => {
    expect((await get(request, '/characters/2147483000')).status()).toBe(404)
    expect((await get(request, '/people/abc')).status()).toBe(404)
  })
})
