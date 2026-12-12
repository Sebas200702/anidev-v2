/**
 * E2E (browser): the manga reader inside the persistent shell opens a
 * chapter, turns pages and keeps the page when the language changes.
 *
 * @module e2e/ui/manga-reader
 * @remarks
 * The e2e seed has no readable chapters, so the manga API answers from route
 * mocks (two languages, the same chapter numbers) and the page images are
 * generated SVGs that print their language and page. The reader, the shell,
 * the engine and the session are the real ones.
 */
import { expect, type Page, test } from '@playwright/test'

const DOCK =
  '/showcase?component=manga-dock&item.resourceId=manga:118&item.payload.chapterId=118&item.payload.language=es'
const PAGE_COUNT = 8

/** Chapters 118 and 119 exist in Spanish (ids 118-119) and English (218-219). */
const chaptersFor = (language: string) =>
  [118, 119].map((number) => ({
    id: number + (language === 'es' ? 0 : 100),
    number,
    language,
    title: null,
    pageCount: PAGE_COUNT,
    providers: [],
  }))

const mockMangaApi = async (page: Page) => {
  await page.route('**/api/manga/2/chapters?*', (route) => {
    const language = new URL(route.request().url()).searchParams.get('lang')
    route.fulfill({
      json: {
        status: 200,
        data: {
          chapters: chaptersFor(language ?? 'es'),
          languages: [
            { language: 'es', count: 2 },
            { language: 'en', count: 2 },
          ],
          pending: false,
        },
      },
    })
  })
  await page.route('**/api/manga/2/chapters', (route) =>
    route.fulfill({
      json: {
        status: 200,
        data: {
          chapters: chaptersFor('es'),
          languages: [
            { language: 'es', count: 2 },
            { language: 'en', count: 2 },
          ],
          pending: false,
        },
      },
    })
  )
  await page.route('**/api/manga/2/chapters/*/pages', (route) => {
    const id = Number(
      route.request().url().split('/chapters/')[1]?.split('/')[0]
    )
    const language = id >= 200 ? 'en' : 'es'
    route.fulfill({
      json: {
        status: 200,
        data: {
          chapter: { id, number: 118, language },
          provider: null,
          pages: Array.from({ length: PAGE_COUNT }, (_, index) => ({
            index,
            url: `/e2e-manga/${language}/${index + 1}.svg`,
          })),
        },
      },
    })
  })
  await page.route('**/e2e-manga/**', (route) => {
    const [language, file] =
      route.request().url().split('/e2e-manga/')[1]?.split('/') ?? []
    route.fulfill({
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="#444"/><text x="40" y="320" fill="#fff" font-size="40">${language} ${file}</text></svg>`,
    })
  })
}

const counter = (page: Page) => page.locator('[data-manga-counter]')
const shownPage = (page: Page) => page.locator('[data-manga-viewport] img')

test.describe('manga reader in the shell', () => {
  test.beforeEach(async ({ page }) => {
    await mockMangaApi(page)
  })

  test('opens a chapter, turns pages and keeps the page when the language changes', async ({
    page,
  }) => {
    await page.goto(DOCK)
    await expect(page.locator('[data-manga-dock-bar]')).toBeVisible()
    await expect(shownPage(page)).toHaveAttribute('src', /\/es\/1\.svg/)
    await expect(counter(page)).toContainText('001')

    // The hero button turns the page; RTL arrows turn it as well.
    await page.getByRole('button', { name: 'Página siguiente' }).click()
    await expect(counter(page)).toContainText('002')
    await page.locator('[data-manga-reader]').focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(counter(page)).toContainText('004')
    await page.keyboard.press('ArrowRight')
    await expect(counter(page)).toContainText('003')
    await expect(shownPage(page)).toHaveAttribute('src', /\/es\/3\.svg/)

    // Language switch is silent: same page, other language.
    await page.getByRole('button', { name: 'ES', exact: true }).click()
    await page.getByRole('menuitemradio', { name: /English/ }).click()
    await expect(shownPage(page)).toHaveAttribute('src', /\/en\/3\.svg/)
    await expect(counter(page)).toContainText('003')
    await expect(
      page.getByRole('button', { name: 'EN', exact: true })
    ).toBeVisible()
  })

  test('floats the current page in the mini-player when the dock is left', async ({
    page,
  }) => {
    await page.goto(DOCK)
    await expect(counter(page)).toContainText('001')
    await page.getByRole('button', { name: 'Página siguiente' }).click()
    await expect(counter(page)).toContainText('002')

    await page.getByRole('link', { name: /All components/ }).click()
    await expect(page.locator('[data-mini-player]')).toBeVisible()
    await expect(
      page.locator(
        '[data-mini-player] [data-engine-surface] img, [data-media-layer] img[alt="Página 2"]'
      )
    ).toBeVisible()
  })
})
