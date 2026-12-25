/**
 * E2E (browser): registration and sign-in pages.
 *
 * @module e2e/ui/auth-pages
 * @remarks
 * Proves the wiring a unit test cannot: the form script, the JSON endpoint,
 * the session cookie, the onboarding and the return to the page the visitor came from.
 */
import { expect, test } from '../fixtures/auth'

test('a visitor registers, completes the onboarding and returns to the page', async ({
  page,
  authedUser,
}) => {
  // Own rate-limit bucket: the whole suite shares one address, and its
  // general budget (60/min) can be spent when the journey gets to Finish,
  // which then answers 429 and keeps the page on the step.
  const address = `10.77.${Date.now() % 250}.${process.pid % 250}`
  await page.route('**/api/**', (route) =>
    route.continue({
      headers: { ...route.request().headers(), 'x-forwarded-for': address },
    })
  )
  await page.goto('/search/anime')
  // A visitor has a local profile menu; the sign-in link lives inside it.
  await page.getByLabel('Account — Guest').click()
  await page.getByRole('link', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/register\?callbackURL=%2Fsearch%2Fanime/)

  await page.getByLabel('Name').fill(authedUser.name)
  await page.getByLabel('Email').fill(authedUser.email)
  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(
    page.getByText('Use at least 12 characters that are hard to guess.')
  ).toBeVisible()

  await page.getByLabel('Password', { exact: true }).fill(authedUser.password)
  await page.getByLabel('Confirm password').fill(authedUser.password)
  await page.getByRole('button', { name: 'Create account' }).click()

  // A new account goes through the onboarding first.
  await expect(page).toHaveURL(/\/onboarding\/profile\?/)
  await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(
    authedUser.name
  )
  await page.getByLabel('Birthday').fill('2001-05-04')
  await page.getByText('Female', { exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page).toHaveURL(/\/onboarding\/taste\?/)
  await page.getByText('Manga', { exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // The tab of the first interest opens, and search finds a favourite.
  await expect(page).toHaveURL(/\/onboarding\/favorites\?/)
  await expect(page.getByLabel('Search manga')).toBeVisible()
  // The tab is server-rendered before its script binds: retry until it takes.
  const animeTab = page.getByRole('button', { name: 'Anime', exact: true })
  await expect(async () => {
    await animeTab.click()
    await expect(animeTab).toHaveAttribute('aria-pressed', 'true', {
      timeout: 1000,
    })
  }).toPass()
  await page.getByLabel('Search anime').fill('cowboy bebop')
  await page
    .locator('[data-search-list]')
    .getByRole('button', { name: /Cowboy Bebop/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // What was picked before is on the profile of the last step.
  await expect(page).toHaveURL(/\/onboarding\/habits\?/)
  await expect(page.getByAltText('Cowboy Bebop')).toBeVisible()
  // A click during the page transition lands on its snapshot and is lost.
  await expect(async () => {
    await page.getByText('Weekly', { exact: true }).click()
    await expect(page.getByRole('radio', { name: 'Weekly' })).toBeChecked({
      timeout: 500,
    })
  }).toPass()
  await page.getByRole('button', { name: 'Continue' }).click()

  // The look is stored and comes with the next page.
  await expect(page).toHaveURL(/\/onboarding\/theme\?/)
  await page.getByText('Light', { exact: true }).first().click()
  await page.getByText('Sakura', { exact: true }).click()
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page).toHaveURL(/\/onboarding\/done\?/)
  await page.getByRole('link', { name: 'Back to where you were' }).click()
  await expect(page).toHaveURL(/\/search\/anime$/)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  // The local profile menu gave way to the signed-in account menu.
  await expect(page.locator('[data-account-guest]')).toHaveCount(0)
  await expect(page.getByLabel(`Account — ${authedUser.name}`)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0)

  // Signed in already: the page has nothing to offer.
  await page.goto('/login')
  await expect(page).toHaveURL(/:\d+\/$/)
})
