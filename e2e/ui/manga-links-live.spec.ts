/**
 * E2E (browser, live): manga surfaces open their own pages and the manga page
 * links its entities.
 *
 * @module e2e/ui/manga-links-live
 * @remarks
 * Needs the real catalog, so it only runs when `E2E_LIVE_BASE_URL` is set
 * (e.g. `E2E_LIVE_BASE_URL=http://localhost:4325`); the hermetic stack seeds
 * no manga. Runs at desktop (1280) and phone (390) widths.
 */
import { expect, type Page, test } from '@playwright/test'

const LIVE = Boolean(process.env.E2E_LIVE_BASE_URL)
const MANGA_ID = 2
const MANGA_PAGE = /\/manga\/\d+\/[^/]+$/

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]

/** Pages hold images that load slowly on a dev server: settle on the DOM. */
const open = async (page: Page, url: string): Promise<void> => {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
}

const expectMangaPage = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL(MANGA_PAGE, { timeout: 60_000 })
  await expect(page.locator('h1')).toHaveCount(1)
}

/** Opens each link in a fresh load and asserts it is not a 404. */
const expectLinksResolve = async (page: Page, hrefs: string[]) => {
  for (const href of hrefs) {
    const response = await page.request.get(href, {
      headers: { accept: 'text/html' },
      timeout: 60_000,
    })
    expect(response.status(), href).toBeLessThan(400)
  }
}

test.describe('manga links', () => {
  test.setTimeout(120_000)
  test.beforeEach((_fixtures, testInfo) => {
    testInfo.skip(!LIVE, 'needs E2E_LIVE_BASE_URL (real catalog)')
  })

  for (const viewport of VIEWPORTS) {
    test.describe(viewport.name, () => {
      test.use({ viewport })

      test('a manga card in search opens its page', async ({ page }) => {
        await open(page, '/search/manga')
        await page.locator('main a[href^="/manga/"]:visible').first().click()
        await expectMangaPage(page)
      })

      test('a manga card on the home shelf opens its page', async ({
        page,
      }) => {
        await open(page, '/')
        await page.locator('main a[href^="/manga/"]:visible').first().click()
        await expectMangaPage(page)
      })

      test('an anime that adapts a manga links its source', async ({
        page,
      }) => {
        // Berserk (1997): its source is the Berserk manga.
        await open(page, '/anime/33')
        await page
          .getByRole('complementary', { name: 'Anime information' })
          .getByRole('link', { name: 'Manga', exact: true })
          .click()
        await expectMangaPage(page)
      })

      test('the manga page links characters, people, tags and chapters', async ({
        page,
      }) => {
        await open(page, `/manga/${MANGA_ID}`)
        await expectMangaPage(page)
        const hrefs = await page
          .locator(
            'a[href^="/search/characters/"], a[href^="/search/staff/"], a[href^="/search/manga/"], a[href^="/manga/"]'
          )
          .evaluateAll((links) => [
            ...new Set(links.map((a) => a.getAttribute('href') ?? '')),
          ])
        expect(
          hrefs.some((href) => href.startsWith('/search/characters/'))
        ).toBe(true)
        expect(
          hrefs.some((href) => href.startsWith('/search/manga/genre-'))
        ).toBe(true)
        await expectLinksResolve(
          page,
          hrefs.filter((href) => !href.includes('/chapter/')).slice(0, 25)
        )
        const chapter = page.locator('a[href*="/chapter/"]').first()
        await chapter.click()
        await expect(page).toHaveURL(/\/manga\/\d+\/chapter\/\d+$/)
        await expect(
          page.getByRole('link', { name: /Chapter \d+/ }).first()
        ).toHaveAttribute('href', MANGA_PAGE)
      })
    })
  }
})
