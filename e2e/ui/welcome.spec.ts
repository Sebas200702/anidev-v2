/**
 * E2E (browser): `/welcome` — the public product landing, its metadata, edge
 * cache header and the opening carousel.
 *
 * @module e2e/ui/welcome
 */
import { expect, test } from '@playwright/test'

test.describe('product landing', () => {
  test('is public, cached and described', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    const response = await page.goto('/welcome')

    expect(response?.status()).toBe(200)
    expect(response?.headers()['cache-control']).toContain('s-maxage=3600')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/welcome$/
    )
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\S/
    )
    await expect(
      page.getByRole('heading', { level: 2, name: 'Your turn.' })
    ).toBeVisible()
    expect(errors).toEqual([])
  })

  test('changes the opening work only when asked', async ({ page }) => {
    await page.goto('/welcome')
    const slides = page.locator('[data-welcome-opening] h2:visible')
    const next = page.getByRole('button', { name: 'Next work' })
    test.skip(!(await next.isVisible()), 'needs two works in the seed') // NOSONAR

    const first = await slides.innerText()
    await next.press('Enter')
    await expect(slides).not.toHaveText(first)
    await page.getByRole('button', { name: 'Previous work' }).click()
    await expect(slides).toHaveText(first)
  })
})
