/**
 * E2E (browser): anime detail page — canonical redirect, composed sections and
 * the anonymous list action.
 *
 * @module e2e/ui/anime-detail
 * @remarks
 * Runs against the seeded anime (no characters, staff or media rows): the
 * secondary sections must disappear without breaking the page (S4), while the
 * hero, info aside and actions still render.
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
    await expect(
      page.getByRole('navigation', { name: 'Anime sections' })
    ).toBeVisible()
    await expect(page.locator('#information-heading')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()

    const addToList = page.getByRole('button', { name: /add to list/i })
    await addToList.click()
    await expect(
      page.getByText('Sign in to add this anime to your lists.')
    ).toBeVisible()

    expect(errors, `page errors:\n${errors.join('\n')}`).toEqual([])
  })
})
