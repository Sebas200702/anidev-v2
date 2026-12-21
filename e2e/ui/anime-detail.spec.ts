/**
 * E2E (browser): anime detail page — canonical redirect, composed sections,
 * tab URLs and the visitor's list action (the form, no sign-in link).
 *
 * @module e2e/ui/anime-detail
 * @remarks
 * Runs against the seeded anime (one character and one staff member, no
 * music, media or relations): the tab bar offers Overview, Characters and
 * Staff, the other tab URLs fall back to Overview, and the hero, info aside
 * and actions render.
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
    // Only the sections with data get a tab.
    const tabs = page.getByRole('navigation', { name: 'Anime sections' })
    await expect(tabs.getByRole('link')).toHaveText([
      'Overview',
      'Episodes',
      'Characters',
      'Staff',
    ])
    await expect(page.locator('#information-heading')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Watch Now' })).toHaveAttribute(
      'href',
      `/anime/${SEED_ANIME_MAL_ID}/episode/1`
    )

    // List and queue share the hero's "Add to" menu.
    await page.locator('[data-add-to-menu] summary').click()
    // A visitor gets the form itself (the guest session is created on the
    // first save), not a link that sends them to sign in.
    const menu = page.locator('[data-add-to-menu]')
    await expect(
      menu.getByRole('button', { name: /add to list/i })
    ).toBeVisible()
    await expect(menu.getByRole('link', { name: /add to list/i })).toHaveCount(
      0
    )
    await expect(menu.locator('[data-sign-in-link]')).toHaveCount(0)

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

    expect((await fetchRaw(`${canonical}/characters`)).status()).toBe(200)

    // The seed has no music: the tab falls back to Overview.
    const empty = await fetchRaw(`${canonical}/music`)
    expect(empty.status()).toBe(302)
    expect(empty.headers().location).toBe(canonical)

    const partial = await fetchRaw(`/partials${canonical}/overview`)
    expect(partial.status()).toBe(200)
    expect(await partial.text()).not.toContain('<html')
  })
})
