/**
 * E2E (browser): home, search and anime page of TV mode, with arrows only.
 *
 * @module e2e/ui/tv-browse
 */
import { expect, type Page, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const TIZEN =
  'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Version/7.0 TV Safari/537.36'

const focusedHref = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('href'))

/** Presses a key until the focus is on a link, as a viewer would. */
const pressUntil = async (page: Page, key: string, href: string) => {
  for (let step = 0; step < 20; step++) {
    if ((await focusedHref(page)) === href) return
    await page.keyboard.press(key)
  }
  expect(await focusedHref(page)).toBe(href)
}

/** Goes down until the focus is on a card of a rail. */
const pressUntilCard = async (page: Page) => {
  const isCard = () =>
    page.evaluate(() => !!document.activeElement?.matches('[data-tv-card]'))
  for (let row = 0; row < 6 && !(await isCard()); row++)
    await page.keyboard.press('ArrowDown')
  expect(await isCard()).toBe(true)
}

test.use({ viewport: { width: 1920, height: 1080 } })

test.describe('TV mode with a remote', () => {
  test('starts on the content and comes back to the same card', async ({
    page,
  }) => {
    await page.goto('/tv')
    await expect
      .poll(() =>
        page.evaluate(() => !!document.activeElement?.closest('main'))
      )
      .toBe(true)
    // Whichever card of the rails: the seed and a real catalog differ.
    await pressUntilCard(page)
    await page.keyboard.press('ArrowRight')
    const href = await focusedHref(page)
    expect(href).toMatch(/^\/tv\/(anime|manga|music)\/\d+$/)
    await page.keyboard.press('Enter')
    await page.waitForURL(`**${href}`)
    await page.keyboard.press('Escape')
    await page.waitForURL('**/tv')
    await expect.poll(() => focusedHref(page)).toBe(href)
  })

  test('searches: type, go down to the results and open one', async ({
    page,
  }) => {
    await page.goto('/tv')
    await pressUntil(page, 'ArrowUp', '/tv')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/tv/search')
    await expect(page.getByPlaceholder('Search anime')).toBeFocused()
    await page.keyboard.type('E2E Seed Anime Alpha')
    await expect(
      page.getByText('Results for “E2E Seed Anime Alpha”')
    ).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect
      .poll(() => focusedHref(page))
      .toBe(`/tv/anime/${SEED_ANIME_MAL_ID}`)
  })

  test('nothing on the home is wider than the screen', async ({ page }) => {
    for (const width of [1280, 1920]) {
      await page.setViewportSize({ width, height: (width * 9) / 16 })
      await page.goto('/tv')
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        )
      ).toBeLessThanOrEqual(0)
    }
  })
})

test.describe('the site on a television', () => {
  test.use({ userAgent: TIZEN })

  test('offers TV mode once and never forces it', async ({ page }) => {
    await page.goto('/')
    const offer = page.getByRole('complementary', { name: 'TV mode' })
    await expect(
      offer.getByRole('link', { name: 'Open TV mode' })
    ).toBeVisible()
    await offer.getByRole('button', { name: 'Not now' }).click()
    await page.reload()
    await expect(offer).toBeHidden()
  })
})
