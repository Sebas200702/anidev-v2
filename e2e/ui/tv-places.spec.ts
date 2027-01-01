/**
 * E2E (browser): the other pages of TV mode, with the keys of a remote.
 *
 * @module e2e/ui/tv-places
 */
import { randomUUID } from 'node:crypto'
import { type Browser, expect, type Page, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID, SEED_MUSIC } from '../fixtures/seed-data'

const ANIME = `/tv/anime/${SEED_ANIME_MAL_ID}`

const focused = (page: Page) => page.locator(':focus')

/** The engine is listening: a key pressed before would be lost. */
const open = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator('html')).toHaveAttribute('data-tv-focus', '')
}

const newPerson = async (browser: Browser): Promise<Page> => {
  const context = await browser.newContext()
  const id = randomUUID()
  const [a, b] = Buffer.from(id.slice(0, 4), 'hex')
  const registered = await context.request.post('/api/auth/register', {
    data: {
      email: `tv-${id}@example.test`,
      password: randomUUID(),
      name: 'E2E TV',
    },
    headers: { 'x-forwarded-for': `10.8.${a}.${b}` },
  })
  expect(registered.ok()).toBeTruthy()
  return context.newPage()
}

test.describe('TV places', () => {
  test('an anime goes into the list, changes status and shows there', async ({
    browser,
  }) => {
    const page = await newPerson(browser)
    await open(page, ANIME)
    const add = page.getByRole('button', { name: 'Add to list' })
    await expect(add).toBeVisible()
    await add.focus()
    await page.keyboard.press('Enter')
    const statuses = page.getByRole('radiogroup', { name: 'My list' })
    await expect(statuses).toBeVisible()
    await expect(focused(page)).toHaveAttribute('aria-checked', 'true')
    const watching = statuses.getByRole('radio', { name: 'Watching' })
    await watching.focus()
    await page.keyboard.press('Enter')
    await expect(watching).toHaveAttribute('aria-checked', 'true')

    await open(page, '/tv/list')
    const row = page.getByRole('region', { name: 'Watching' })
    await expect(row.getByRole('link')).toHaveAttribute('href', ANIME)
  })

  test('a filter keeps the focus on its row, and Back leaves the page', async ({
    page,
  }) => {
    await open(page, '/tv')
    await page
      .getByRole('navigation')
      .getByRole('link', { name: 'Explore' })
      .focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/tv\/explore$/)
    await page
      .getByRole('navigation', { name: 'Format' })
      .getByRole('link', { name: 'Movie' })
      .focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/format=Movie/)
    await expect(focused(page)).toHaveText('Movie')
    await page.keyboard.press('Escape')
    await expect(page).toHaveURL(/\/tv$/)
  })

  test('a preference stays chosen', async ({ page }) => {
    await open(page, '/tv/settings')
    const sizes = page.getByRole('radiogroup', { name: 'Size' })
    const chosen = sizes.getByRole('radio', { checked: true })
    await expect(chosen).toHaveText('100%')
    await sizes.getByRole('radio', { name: '150%' }).focus()
    await page.keyboard.press('Enter')
    await expect(chosen).toHaveText('150%')
    // Only its own button goes full screen, and the page never hides.
    expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(
      true
    )
    await expect(page.locator('html')).toBeVisible()
    await page.reload()
    await expect(chosen).toHaveText('150%')
  })

  test('the queue of a song opens, and Back closes only it', async ({
    page,
  }) => {
    const song = `/tv/music/${SEED_MUSIC[0].id}`
    await open(page, song)
    await page.getByRole('button', { name: 'Up next' }).focus()
    await page.keyboard.press('Enter')
    const queue = page.getByRole('region', { name: 'Up next' })
    await expect(queue).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(queue).toBeHidden()
    await expect(page).toHaveURL(new RegExp(`${song}$`))
  })
})
