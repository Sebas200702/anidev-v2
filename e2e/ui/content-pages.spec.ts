/**
 * E2E (browser): the footer's static pages exist, have one heading and no
 * horizontal overflow, and the redesigned ones expose their structure.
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

for (const path of ['faq', 'contact', 'privacy', 'terms']) {
  test(`/${path} does not overflow horizontally on a phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(`/${path}`)
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('/faq has category cards, accordions and FAQPage JSON-LD', async ({
  page,
}) => {
  await page.goto('/faq')
  await expect(
    page.getByRole('navigation', { name: 'Question topics' }).getByRole('link')
  ).toHaveCount(4)
  await expect(
    page.locator('main details:not(.xl\\:hidden)').first()
  ).toBeVisible()
  const ld = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent()
  expect(JSON.parse(ld ?? '{}')['@type']).toBe('FAQPage')
  await expect(page.getByRole('link', { name: /Contact us/ })).toBeVisible()
})

test('/contact shows the channel cards and the checklist', async ({ page }) => {
  await page.goto('/contact')
  await expect(
    page.getByRole('link', { name: /contact@anidev.app/ })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Before you write' })
  ).toBeVisible()
})

test('/privacy has the summary, both tables and the sticky contents', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/privacy')
  await expect(
    page.getByRole('heading', { name: 'Never sold, no ads' })
  ).toBeVisible()
  await expect(
    page.getByRole('region', {
      name: 'Third parties involved in running AniDev',
    })
  ).toBeVisible()
  await expect(
    page.getByRole('region', {
      name: 'How long data is kept and how to remove it',
    })
  ).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'On this page' })
  ).toBeVisible()
})
