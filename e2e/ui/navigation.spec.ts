/**
 * E2E (browser): the shell navigation — header, footer and phone tab bar lead
 * to the landings and the calendar; phones reach AniParty from the profile menu.
 *
 * @module e2e/ui/navigation
 */
import { expect, test } from '@playwright/test'

const LANDINGS = ['/anime', '/manga', '/music', '/calendar', '/news']

test.describe('shell navigation', () => {
  test('links the header and footer to the landings', async ({ page }) => {
    await page.goto('/about')

    const header = page.getByRole('navigation', { name: 'Main' })
    for (const [index, href] of [...LANDINGS, '/party'].entries()) {
      await expect(header.getByRole('link').nth(index)).toHaveAttribute(
        'href',
        href
      )
    }
    await expect(header.getByRole('link').nth(4)).toHaveText('News')
    const browse = page.getByRole('navigation', { name: 'Browse' })
    for (const [index, href] of [...LANDINGS, '/tv'].entries())
      await expect(browse.getByRole('link').nth(index)).toHaveAttribute(
        'href',
        href
      )
    await expect(browse.getByRole('link')).toHaveCount(LANDINGS.length + 1)

    await header.getByRole('link', { name: 'Calendar' }).click()
    await expect(page).toHaveURL(/\/calendar$/)
    await expect(
      header.getByRole('link', { name: 'Calendar' })
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      page.locator('[data-account-menu] a[href="/party"]')
    ).toBeHidden()
  })

  test('puts Calendar in the phone tab bar and AniParty in the menu', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/anime')

    const tabs = page.getByRole('navigation', { name: 'Primary' })
    await expect(tabs.getByRole('link')).toHaveText([
      'Home',
      'Anime',
      'Manga',
      'Music',
      'Calendar',
      'News',
    ])
    await expect(tabs.getByRole('link', { name: 'Anime' })).toHaveAttribute(
      'aria-current',
      'page'
    )

    await page.locator('[data-account-menu] summary').click()
    await page.locator('[data-account-menu] a[href="/party"]').click()
    await expect(page).toHaveURL(/\/party$/)
  })
})
