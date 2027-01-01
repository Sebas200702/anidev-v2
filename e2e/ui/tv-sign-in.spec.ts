/**
 * E2E (browser): a TV signs in with a code approved on a phone.
 *
 * @module e2e/ui/tv-sign-in
 */
import { randomInt } from 'node:crypto'
import { type Browser, devices, type Page } from '@playwright/test'
import { type AuthedUser, expect, test } from '../fixtures/auth'

// An address per test, or the requests of the whole suite share one rate limit.
test.use({
  extraHTTPHeaders: async ({}, use) => {
    await use({
      'x-forwarded-for': `10.11.${randomInt(256)}.${randomInt(256)}`,
    })
  },
})

const CODE = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/

const openTv = async (page: Page): Promise<string> => {
  await page.goto('/tv/login')
  const code = page.locator('[data-device-user-code]')
  await expect(code).toHaveText(CODE)
  await expect(page.getByRole('button', { name: 'New code' })).toBeFocused()
  return ((await code.textContent()) ?? '').trim()
}

const openPhone = async (
  browser: Browser,
  baseURL: string | undefined,
  user?: AuthedUser
): Promise<Page> => {
  const context = await browser.newContext({ ...devices['Pixel 7'], baseURL })
  if (user) {
    const answer = await context.request.post('/api/auth/register', {
      data: user,
    })
    expect(answer.ok()).toBe(true)
  }
  return context.newPage()
}

test.describe('signing a TV in from a phone', () => {
  test('approves the code and the TV comes in', async ({
    page,
    browser,
    baseURL,
    authedUser,
  }) => {
    const code = await openTv(page)
    const phone = await openPhone(browser, baseURL, authedUser)
    await phone.goto(`/link?code=${code}`)
    await expect(phone.getByText(code)).toBeVisible()
    await expect(
      phone.getByRole('definition').getByText(authedUser.email)
    ).toBeVisible()
    await phone.getByRole('button', { name: 'Approve' }).click()
    await expect(phone.getByText('Your TV is signing in')).toBeVisible()
    await page.waitForURL(/\/tv$/, { timeout: 15_000 })
    const session = await page.request.get('/api/auth/session')
    expect(JSON.stringify(await session.json())).toContain(authedUser.email)
    // The code worked once: it is of no use to anybody else.
    await phone.goto(`/link?code=${code}`)
    await expect(phone.getByText(/not valid or has expired/)).toBeVisible()
    await phone.context().close()
  })

  test('a refused code gives the TV a new one, not a session', async ({
    page,
    browser,
    baseURL,
    authedUser,
  }) => {
    const code = await openTv(page)
    const phone = await openPhone(browser, baseURL, authedUser)
    await phone.goto('/link')
    await phone.getByLabel('Code of the TV').fill(code.toLowerCase())
    await phone.getByRole('button', { name: 'Next' }).click()
    await phone.getByRole('button', { name: 'It is not mine' }).click()
    await expect(phone.getByText('was not signed in')).toBeVisible()
    await expect(page.getByText('It was not approved')).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.locator('[data-device-user-code]')).not.toHaveText(code)
    expect(page.url()).toContain('/tv/login')
    await phone.context().close()
  })

  test('asks a signed-out phone to sign in first, keeping the code', async ({
    browser,
    baseURL,
  }) => {
    const phone = await openPhone(browser, baseURL)
    await phone.goto('/link?code=ABCD-2345')
    await phone.waitForURL(/\/login/)
    expect(new URL(phone.url()).searchParams.get('callbackURL')).toBe(
      '/link?code=ABCD-2345'
    )
    await phone.context().close()
  })
})
