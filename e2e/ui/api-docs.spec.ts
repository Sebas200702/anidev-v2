/**
 * E2E (browser): /docs is a developer portal with a working Try-it console.
 *
 * @module e2e/ui/api-docs
 */
import { expect, test } from '@playwright/test'

test('/docs lists endpoints by domain and does not overflow on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/docs')
  await expect(page.locator('#get-anime-malid')).toBeAttached()
  await expect(page.locator('#get-health')).toBeAttached()
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('Try it sends the request and shows the status', async ({ page }) => {
  await page.goto('/docs')
  const card = page.locator('#get-health')
  await card.scrollIntoViewIfNeeded()
  await card.getByRole('button', { name: 'Send request' }).click()
  await expect(card.getByTestId('try-status')).toHaveText('HTTP 200')
})

test('code sample tabs switch without JavaScript state', async ({ page }) => {
  await page.goto('/docs')
  const card = page.locator('#get-health')
  await card.getByText('Python', { exact: true }).click()
  await expect(card.locator('pre', { hasText: 'requests.get' })).toBeVisible()
})
