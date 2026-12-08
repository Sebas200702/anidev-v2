/**
 * E2E (browser): anime detail page — canonical redirect, composed sections,
 * tab URLs and the anonymous list action.
 *
 * @module e2e/ui/anime-detail
 * @remarks
 * Runs against the seeded anime (no characters, staff, music or media rows):
 * only the Overview tab exists, so the tab bar is not rendered and every
 * other tab URL falls back to Overview, while the hero, info aside and
 * actions still render.
 */
import { expect, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

test.describe('anime detail page', () => {
  test('renders the composed page for an anonymous visitor', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    const response = await page.goto(`/anime/${SEED_ANIME_MAL_ID}`)
    expect(response?.status()).toBe(200)
    await expect(page).toHaveURL(new RegExp(`/anime/${SEED_ANIME_MAL_ID}/.+`))

    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText(/E2E Seed Anime Alpha/i)
    // A lone Overview tab needs no tab bar.
    await expect(
      page.getByRole('navigation', { name: 'Anime sections' })
    ).toHaveCount(0)
    await expect(page.locator('#information-heading')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Watch Now' })).toHaveAttribute(
      'href',
      new RegExp(`/anime/${SEED_ANIME_MAL_ID}/[^/]+/watch$`)
    )

    const addToList = page.getByRole('button', { name: /add to list/i })
    await addToList.click()
    await expect(
      page.getByText('Sign in to add this anime to your lists.')
    ).toBeVisible()

    expect(errors, `page errors:\n${errors.join('\n')}`).toEqual([])
  })

  test('resolves tab URLs: canonical slug, overview, unknown and empty tabs', async ({
    page,
  }) => {
    const base = `/anime/${SEED_ANIME_MAL_ID}`
    await page.goto(base)
    const canonical = new URL(page.url()).pathname
    const fetchRaw = (path: string) =>
      page.request.get(path, { maxRedirects: 0 })

    const stale = await fetchRaw(`${base}/stale-slug/staff`)
    expect(stale.status()).toBe(301)
    expect(stale.headers().location).toBe(`${canonical}/staff`)

    const overview = await fetchRaw(`${canonical}/overview`)
    expect(overview.status()).toBe(301)
    expect(overview.headers().location).toBe(canonical)

    expect((await fetchRaw(`${canonical}/bogus`)).status()).toBe(404)

    // The seed has no characters: the tab falls back to Overview.
    const empty = await fetchRaw(`${canonical}/characters`)
    expect(empty.status()).toBe(302)
    expect(empty.headers().location).toBe(canonical)

    const partial = await fetchRaw(`/partials${canonical}/overview`)
    expect(partial.status()).toBe(200)
    expect(await partial.text()).not.toContain('<html')
  })
})
