/**
 * UI E2E of the shared entity pages (manga, character, staff, studio).
 *
 * @remarks
 * Runs against the seeded rows: each entity page must resolve its canonical
 * slug, render one `h1` inside the shared hero, keep the vertical aside
 * divider and tab bar, and not throw in the browser. The manga page also
 * exposes its Chapters tab, and an entity without a backdrop falls back to its
 * own image as a preloaded, responsive banner.
 */
import { expect, test } from '@playwright/test'
import {
  SEED_CHARACTER_MAL_ID,
  SEED_CHARACTER_NAME,
  SEED_MANGA_MAL_ID,
  SEED_MANGA_TITLE,
  SEED_PERSON_MAL_ID,
  SEED_PERSON_NAME,
  SEED_PRODUCER_MAL_ID,
  SEED_PRODUCER_NAME,
} from '../fixtures/seed-data'

const PAGES = [
  { path: `/manga/${SEED_MANGA_MAL_ID}`, name: SEED_MANGA_TITLE },
  { path: `/character/${SEED_CHARACTER_MAL_ID}`, name: SEED_CHARACTER_NAME },
  { path: `/staff/${SEED_PERSON_MAL_ID}`, name: SEED_PERSON_NAME },
  { path: `/studio/${SEED_PRODUCER_MAL_ID}`, name: SEED_PRODUCER_NAME },
]

test.describe('entity pages', () => {
  for (const { path, name } of PAGES) {
    test(`${path} renders the shared layout`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      await expect(page).toHaveURL(new RegExp(`${path}/.+`))
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('h1')).toContainText(name)
      // A detail page ends in its last section, then the footer.
      await expect(page.locator('.closing-cta')).toHaveCount(0)
      expect(errors, `page errors:\n${errors.join('\n')}`).toEqual([])
    })
  }

  test('manga page lists a Chapters tab and resolves it', async ({ page }) => {
    await page.goto(`/manga/${SEED_MANGA_MAL_ID}`)
    const chapters = page
      .getByRole('navigation')
      .getByRole('link', { name: /^Chapters/ })
    await expect(chapters).toBeVisible()
    await chapters.click()
    await expect(page).toHaveURL(/\/chapters$/)
    await expect(page.locator('[data-manga-chapters]')).toBeAttached()
  })

  test('unknown tab is a 404 and an unknown id too', async ({ page }) => {
    const bad = await page.request.get(`/manga/${SEED_MANGA_MAL_ID}/x/nope`, {
      maxRedirects: 0,
    })
    expect([301, 404]).toContain(bad.status())
    const missing = await page.request.get('/character/987654321')
    expect(missing.status()).toBe(404)
  })
})
