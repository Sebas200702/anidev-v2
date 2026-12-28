/**
 * E2E API tests for the legacy entity paths that now 301 to the slug pages.
 *
 * @module e2e/api/legacy-entity-urls
 * @remarks
 * `/characters/:id` and `/people/:id` were emitted by older payloads and 404ed.
 * `/anime/<Title>_<id>` and `/music/<Title>_<id>` are v1 URLs search engines
 * still hold.
 * The assertions run over HTTP without following redirects.
 */
import { expect, test } from '@playwright/test'
import {
  SEED_ANIME_MAL_ID,
  SEED_CHARACTER_MAL_ID,
  SEED_MUSIC,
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

test.describe('v1 title_id paths', () => {
  const cases = [
    { section: 'anime', id: SEED_ANIME_MAL_ID },
    { section: 'music', id: SEED_MUSIC[0].id },
  ]

  for (const { section, id } of cases) {
    test(`301s /${section}/<title>_<id> to the slug URL in one hop`, async ({
      request,
    }) => {
      const res = await get(request, `/${section}/Old_Title-V1_${id}?ref=x`)
      expect(res.status()).toBe(301)
      const { location } = res.headers()
      expect(location).toMatch(new RegExp(`^/${section}/${id}/[^/?]+\\?ref=x$`))
      expect((await get(request, location)).status()).toBe(200)
    })

    test(`404s unknown and malformed /${section} v1 paths`, async ({
      request,
    }) => {
      for (const segment of [
        'Title_2147483000',
        `_${id}`,
        'Title_',
        `Title_0${id}`,
        'Title_99999999999',
        `Title-${id}`,
      ]) {
        const res = await get(request, `/${section}/${segment}`)
        expect(res.status(), segment).toBe(404)
      }
    })
  }
})
