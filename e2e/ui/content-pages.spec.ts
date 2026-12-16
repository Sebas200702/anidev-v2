/**
 * E2E (browser): the footer's static pages exist and have one heading.
 *
 * @module e2e/ui/content-pages
 */
import { expect, test } from '@playwright/test'

for (const path of ['about', 'faq', 'docs', 'contact', 'privacy', 'terms']) {
  test(`/${path} renders with a single h1`, async ({ page }) => {
    const response = await page.goto(`/${path}`)
    expect(response?.status()).toBe(200)
    await expect(page.locator('main h1')).toHaveCount(1)
  })
}
