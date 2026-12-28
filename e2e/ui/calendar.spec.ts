/**
 * E2E (browser): `/calendar` — metadata, edge cache header, both views, the
 * season partial and the sitemap over the real stack.
 *
 * @module e2e/ui/calendar
 */
import { expect, test } from '@playwright/test'

test.describe('calendar', () => {
  for (const [path, canonical] of [
    ['/calendar', /\/calendar$/],
    ['/calendar?view=season&season=fall', /\/calendar\?view=season.*=fall$/],
  ] as const) {
    test(`renders ${path} with its metadata`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      const response = await page.goto(path)

      expect(response?.status()).toBe(200)
      expect(response?.headers()['cache-control']).toContain('s-maxage=3600')
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        canonical
      )
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /\S/
      )
      expect(errors).toEqual([])
    })
  }

  test('writes the hours in the viewer zone', async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: 'America/Bogota' })
    const page = await context.newPage()

    await page.goto('/calendar')

    await expect(page.locator('[data-zone-name]').first()).toContainText(
      'Bogota'
    )
    await context.close()
  })

  test('jumps to a far year from the year picker', async ({ page }) => {
    await page.goto('/calendar?view=season&season=fall')
    const picker = page.locator('[data-year-picker]')

    await picker.getByLabel(/Choose year/).click()
    await picker.getByRole('link', { name: '1998', exact: true }).click()

    await expect(page).toHaveURL(/[?&]year=1998(&|$)/)
    await expect(page.getByRole('heading', { name: /Fall 1998/ })).toBeVisible()
  })

  test('serves the season partial without a document', async ({ request }) => {
    const response = await request.get(
      '/partials/calendar/season?view=season&page=2'
    )

    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toContain('s-maxage=3600')
    const body = await response.text()
    expect(body).toContain('data-season-more')
    expect(body).not.toContain('<head')
  })

  test('is listed in the static sitemap', async ({ request }) => {
    const index = await (await request.get('/sitemap.xml')).text()
    const file = /\/sitemaps\/(static[\w-]*\.xml)/.exec(index)?.[1]
    const body = await (await request.get(`/sitemaps/${file}`)).text()

    expect(body).toMatch(/<loc>[^<]*\/calendar<\/loc>/)
  })
})
