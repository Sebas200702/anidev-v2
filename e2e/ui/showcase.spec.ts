/**
 * E2E — the component catalog and its playground.
 *
 * @module e2e/ui/showcase.spec
 * @remarks Needs no seeded rows: every entry falls back to its fixture.
 */
import { expect, test } from '@playwright/test'

test.describe('component showcase', () => {
  test('finds a component the catalog does not draw', async ({ page }) => {
    await page.goto('/showcase')
    const drawn = page.locator('[data-catalog] a[href$="component=button"]')
    await expect(drawn).toBeVisible()

    const hidden = page.locator('[data-catalog] a[href$="component=confirm"]')
    await expect(hidden).toBeHidden()
    await page.getByLabel('Find a component').fill('Confirm')
    await expect(hidden).toBeVisible()
    await expect(drawn).toBeHidden()

    await hidden.click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Confirm' })
    ).toBeVisible()
  })

  test('drives a component from its controls', async ({ page }) => {
    await page.goto('/showcase?component=button')
    await expect(
      page.getByRole('navigation', { name: 'Stage width' })
    ).toBeVisible()
    await page
      .getByRole('navigation', { name: 'Stage width' })
      .getByRole('link', { name: 'Mobile' })
      .click()
    await expect(page).toHaveURL(/width=mobile/)
    await expect(
      page.getByRole('heading', { level: 2, name: 'Props' })
    ).toBeVisible()
  })
})

test.describe('design system', () => {
  test('repaints with the accent you pick', async ({ page }) => {
    await page.goto('/design-system')
    const watch = page.locator('#buttons .button-primary').first()
    const before = await watch.evaluate(
      (node) => getComputedStyle(node).backgroundColor
    )
    await page.getByTitle('Green').click()
    await expect
      .poll(() =>
        watch.evaluate((node) => getComputedStyle(node).backgroundColor)
      )
      .not.toBe(before)
  })
})
