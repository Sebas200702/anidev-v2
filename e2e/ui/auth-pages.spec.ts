/**
 * E2E (browser): registration and sign-in pages.
 *
 * @module e2e/ui/auth-pages
 * @remarks
 * Proves the wiring a unit test cannot: the form script, the JSON endpoint,
 * the session cookie, the onboarding and the return to the page the visitor came from.
 */
import { expect, test } from '../fixtures/auth'

test('a visitor registers, creates a profile and returns to the page', async ({
  page,
  authedUser,
}) => {
  // Own rate-limit bucket: the whole suite shares one address (10/min).
  await page.route('**/api/auth/register', (route) =>
    route.continue({
      headers: {
        ...route.request().headers(),
        'x-forwarded-for': `10.77.${Date.now() % 250}.${process.pid % 250}`,
      },
    })
  )
  await page.goto('/search/anime')
  await page.getByRole('link', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/register\?callbackURL=%2Fsearch%2Fanime/)

  await page.getByLabel('Name').fill(authedUser.name)
  await page.getByLabel('Email').fill(authedUser.email)
  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible()

  await page.getByLabel('Password', { exact: true }).fill(authedUser.password)
  await page.getByRole('button', { name: 'Create account' }).click()

  // A new account goes through the onboarding first.
  await expect(page).toHaveURL(/\/onboarding\/profile\?/)
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(
    authedUser.name
  )
  await page.getByLabel('Birthday').fill('2001-05-04')
  await page.getByText('Female', { exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL(/\/search\/anime$/)
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0)

  // Signed in already: the page has nothing to offer.
  await page.goto('/login')
  await expect(page).toHaveURL(/:\d+\/$/)
})
