/**
 * E2E (browser): home page smoke — renders and is free of console errors.
 *
 * @module e2e/ui/smoke
 * @remarks
 * The growth point for UI E2E. Kept minimal today (thin frontend); real user
 * flows land here as pages ship.
 */
import { expect, test } from '@playwright/test'

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

test.describe('home page', () => {
  test('renders with a title and no console errors', async ({ page }) => {
    // The seeded slide's artwork is a placeholder URL the media proxy cannot
    // fetch: answer it with a 1x1 image instead of a failed resource load.
    await page.route('**/media/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL })
    )
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))

    const response = await page.goto('/')
    expect(response?.status() ?? 0).toBeLessThan(400)
    await expect(page).toHaveTitle(/.+/)

    // Single-h1 contract (F.3): the shell brand is not a heading.
    await expect(page.locator('h1')).toHaveCount(1)

    // The seed gives one title a banner and a clear logo (`seed-carousel`), so
    // the hero carousel renders (it is omitted only when no title has artwork) — and the single-h1
    // contract above holds with its slides on the page.
    const carousel = page.locator('#shared-carousel')
    await expect(carousel).toHaveCount(1)
    await expect(carousel).toHaveAttribute('aria-label', 'Featured anime')

    expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([])
  })
})
