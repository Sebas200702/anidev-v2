/**
 * E2E (browser): the `/anime`, `/manga` and `/music` landings — status,
 * title, canonical, edge cache header and sitemap entry over the real stack.
 *
 * @module e2e/ui/catalog-landings
 */
import { expect, test } from '@playwright/test'

const LANDINGS = [
  { path: '/anime', edge: 's-maxage=3600' },
  { path: '/manga', edge: 's-maxage=3600' },
  { path: '/music', edge: 's-maxage=3600' },
]

test.describe('catalog landings', () => {
  for (const { path, edge } of LANDINGS) {
    test(`renders ${path} with its metadata`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      const response = await page.goto(path)

      expect(response?.status()).toBe(200)
      expect(response?.headers()['cache-control']).toContain(edge)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`${path}$`)
      )
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /\S/
      )
      expect(errors).toEqual([])
    })
  }

  test('lists the landings in the static sitemap', async ({ request }) => {
    const index = await (await request.get('/sitemap.xml')).text()
    const file = /\/sitemaps\/(static[\w-]*\.xml)/.exec(index)?.[1]
    const body = await (await request.get(`/sitemaps/${file}`)).text()

    for (const { path } of LANDINGS) {
      expect(body).toMatch(new RegExp(`<loc>[^<]*${path}</loc>`))
    }
  })
})
