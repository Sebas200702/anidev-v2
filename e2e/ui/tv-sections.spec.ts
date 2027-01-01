/**
 * E2E (browser): the sections TV mode shares with the site, with a remote.
 *
 * @module e2e/ui/tv-sections
 */
import { randomUUID } from 'node:crypto'
import { type Browser, expect, type Page, test } from '@playwright/test'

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

/** Goes down until the focus is inside `selector`. */
const reach = async (page: Page, selector: string) => {
  const isInside = () =>
    page.evaluate(
      (target) => !!document.activeElement?.closest(target),
      selector
    )
  for (let step = 0; step < 40 && !(await isInside()); step++)
    await page.keyboard.press('ArrowDown')
  expect(await isInside()).toBe(true)
}

const count = (page: Page, selector: string) => page.locator(selector).count()

test.describe('sections of the site on a TV', () => {
  test('the home reaches its last section and every link stays on the TV', async ({
    page,
  }) => {
    await open(page, '/tv')
    await reach(page, '[data-closing-cta]')
    await expect(focused(page)).toHaveAttribute('href', '/tv/search')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/tv/search')
  })

  test('a turned card takes the focus to its anime', async ({ page }) => {
    await open(page, '/tv/anime')
    test.skip((await count(page, '[data-cta-card]')) < 3, 'too few anime')
    await reach(page, '[data-anime-cta]')
    await page.keyboard.press('Enter')
    await expect(focused(page)).toHaveText(/Watch/)
    await page.keyboard.press('Enter')
    await page.waitForURL(/\/tv\/anime\/\d+$/)
  })

  test('the week is saved with the remote', async ({ browser }) => {
    const page = await newPerson(browser)
    await open(page, '/tv/calendar')
    const first = page.locator('[data-week-pick]').first()
    test.skip((await first.count()) === 0, 'nothing airs this week')
    await expect(page.locator('[data-week-save]')).toBeVisible()
    await reach(page, '[data-week-pick]')
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(focused(page)).toHaveText(/Save to my list/)
    await page.keyboard.press('Enter')
    await expect(
      page.getByText('Saved 1 show to your list').last()
    ).toBeVisible()
  })
})
