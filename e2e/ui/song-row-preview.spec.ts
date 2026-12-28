/**
 * E2E (browser): the preview button on a song row's cover takes its own clicks,
 * although the row's play link is stretched over the whole row.
 *
 * @module e2e/ui/song-row-preview
 * @remarks
 * Hit testing only, on the themes list of the `/showcase` playground.
 */
import { expect, test } from '@playwright/test'

test.describe('song row', () => {
  test('preview button is clickable above the row link', async ({ page }) => {
    await page.goto('/showcase?component=anime-music')
    // The themes open as cards; the rows are behind the switch.
    await page
      .locator('#music [data-view-switch] label', { hasText: 'List' })
      .click()
    const cover = page
      .locator('.song-row-cover')
      .and(page.locator(':visible'))
      .first()
    await cover.scrollIntoViewIfNeeded()

    const hits = await cover.evaluate((element) => {
      const button = element.querySelector('[data-preview-btn]')
      const link = element
        .closest('.song-row')
        ?.querySelector('a[data-theme-play]')
      if (!button || !link) return null
      const at = (x: number, y: number) => document.elementFromPoint(x, y)
      const centre = button.getBoundingClientRect()
      const corner = element.getBoundingClientRect()
      return {
        button: button.contains(
          at(centre.x + centre.width / 2, centre.y + centre.height / 2)
        ),
        link: at(corner.x - 6, corner.y + 4) === link,
      }
    })

    expect(hits).toEqual({ button: true, link: true })
  })
})
