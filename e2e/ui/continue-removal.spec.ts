/**
 * E2E (browser): removing a title from "Continue where you left off".
 *
 * @module e2e/ui/continue-removal
 * @remarks
 * A signed-in account with one saved episode: the removal is asked about,
 * done on the server, and its Undo is still true after a reload.
 */
import { randomUUID } from 'node:crypto'
import { type Browser, expect, type Page, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const openShelf = async (browser: Browser): Promise<Page> => {
  const context = await browser.newContext()
  const id = randomUUID()
  const [a, b] = Buffer.from(id.slice(0, 4), 'hex')
  const headers = { 'x-forwarded-for': `10.8.${a}.${b}` }
  const registered = await context.request.post('/api/auth/register', {
    data: {
      email: `continue-${id}@example.test`,
      password: randomUUID(),
      name: 'E2E',
    },
    headers,
  })
  expect(registered.ok()).toBeTruthy()
  const saved = await context.request.put('/api/user/watch-progress', {
    data: {
      animeId: SEED_ANIME_MAL_ID,
      episodeId: 1,
      episodeNumber: 1,
      progressSeconds: 100,
      durationSeconds: 1400,
    },
  })
  expect(saved.ok()).toBeTruthy()
  const page = await context.newPage()
  await page.goto('/')
  return page
}

const card = (page: Page) =>
  page.locator(`[data-continue-card="anime"]:not(template *)`).first()

const cross = (page: Page) =>
  card(page).getByRole('button', { name: /^Remove .* from the list$/ })

test.describe('Continue where you left off', () => {
  test('Escape cancels the question and gives the focus back', async ({
    browser,
  }) => {
    const page = await openShelf(browser)
    await cross(page).focus()
    await page.keyboard.press('Enter')
    const question = page.getByRole('dialog')
    await expect(
      question.getByRole('button', { name: 'Keep it' })
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(question).toBeHidden()
    await expect(cross(page)).toBeFocused()
    await expect(card(page)).toBeVisible()
  })

  test('a removal is undone for good', async ({ browser }) => {
    const page = await openShelf(browser)
    await cross(page).click()
    const removed = page.waitForResponse(
      (response) =>
        response.url().includes('/api/user/continue') &&
        response.request().method() === 'DELETE'
    )
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove', exact: true })
      .click()
    expect((await removed).ok()).toBeTruthy()
    await expect(card(page)).toHaveCount(0)
    const restored = page.waitForResponse(
      (response) =>
        response.url().includes('/api/user/continue') &&
        response.request().method() === 'PUT'
    )
    await page.getByRole('button', { name: 'Undo' }).click()
    expect((await restored).ok()).toBeTruthy()
    await page.reload()
    await expect(card(page)).toBeVisible()
  })
})
