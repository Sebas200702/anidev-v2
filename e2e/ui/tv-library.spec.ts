/**
 * E2E (browser): manga and music in TV mode, with the keys of a remote.
 *
 * @module e2e/ui/tv-library
 */
import { expect, type Page, test } from '@playwright/test'
import { SEED_MANGA_MAL_ID, SEED_MUSIC } from '../fixtures/seed-data'

const PAGES = 3
const MANGA = `/tv/manga/${SEED_MANGA_MAL_ID}`
const SONG = `/tv/music/${SEED_MUSIC[0].id}`

const mockChapters = async (page: Page) => {
  const chapters = [1, 2].map((number) => ({
    id: number,
    number,
    language: 'es',
    title: null,
    pageCount: PAGES,
    providers: [],
  }))
  await page.route(/\/api\/manga\/\d+\/chapters(\?.*)?$/, (route) =>
    route.fulfill({
      json: {
        status: 200,
        data: {
          chapters,
          languages: [{ language: 'es', count: 2 }],
          pending: false,
        },
      },
    })
  )
  await page.route(/\/api\/manga\/\d+\/chapters\/n?\d+\/pages/, (route) =>
    route.fulfill({
      json: {
        status: 200,
        data: {
          chapter: { id: 1, number: 1, language: 'es' },
          provider: null,
          pages: Array.from({ length: PAGES }, (_, index) => ({
            index,
            url: `/e2e-manga/${index + 1}.svg`,
          })),
        },
      },
    })
  )
  await page.route('**/e2e-manga/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="#444"/></svg>',
    })
  )
}

test.use({ viewport: { width: 1920, height: 1080 } })

test.describe('manga and music on a TV', () => {
  test('the search finds them beside anime', async ({ page }) => {
    await page.goto('/tv/search')
    const field = page.getByPlaceholder('Search anime, manga or music')
    await expect(field).toBeFocused()
    await page.keyboard.type('E2E Seed')
    await expect(page.getByText('Results for “E2E Seed”')).toBeVisible()
    for (const [name, href] of [
      ['Anime', '/tv/anime/'],
      ['Manga', MANGA],
      ['Music', SONG],
    ])
      await expect(
        page.getByRole('region', { name }).locator(`a[href^="${href}"]`).first()
      ).toBeAttached()
  })

  test('reads a chapter and closes one layer at a time', async ({ page }) => {
    await mockChapters(page)
    await page.goto(`${MANGA}/chapter/n1`)
    const shown = page.locator('[data-manga-viewport] img')
    await expect(shown).toHaveAttribute('src', /\/1\.svg/)
    // A manga is read from right to left.
    await page.keyboard.press('ArrowLeft')
    await expect(shown).toHaveAttribute('src', /\/2\.svg/)
    await page.keyboard.press('ArrowRight')
    await expect(shown).toHaveAttribute('src', /\/1\.svg/)

    await page.keyboard.press('Enter')
    const settings = page.getByRole('button', { name: 'Reading' })
    await expect(settings).toBeFocused()
    await page.keyboard.press('Enter')
    const panel = page.getByRole('region', { name: 'Playback settings' })
    await expect(panel).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(settings).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(settings).toBeHidden()

    for (let turn = 0; turn < PAGES; turn++)
      await page.keyboard.press('ArrowLeft')
    await expect(page.getByText('End of chapter 1')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.waitForURL(`**${MANGA}`)
    await expect(
      page
        .getByRole('region', { name: 'Chapters', exact: true })
        .locator(`a[href^="${MANGA}/chapter/"] img`)
        .first()
    ).toHaveAttribute('src', /^\/media\/manga\//)
  })

  test('a song opens with the focus on its buttons', async ({ page }) => {
    await page.goto(SONG)
    await expect(
      page.getByRole('heading', { name: SEED_MUSIC[0].title }).first()
    ).toBeAttached()
    await expect(page.getByRole('slider', { name: 'Position' })).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(() => !!document.activeElement?.closest('button'))
      )
      .toBe(true)
    await page.keyboard.press('Escape')
    await page.waitForURL('**/tv')
  })
})
