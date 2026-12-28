/**
 * E2E (browser): the app shell is the only thing that scrolls.
 *
 * @module e2e/ui/shell-scroll
 * @remarks
 * `#app` is the scroll container. An absolute descendant with no positioned
 * ancestor inside it (`sr-only` text in the footer) stretches the document
 * instead, so the page keeps scrolling into blank space past the footer.
 */
import { expect, test } from '@playwright/test'

const PATHS = ['/', '/anime', '/manga', '/music', '/search', '/about']

test.describe('shell scroll', () => {
  for (const path of PATHS) {
    test(`${path} does not scroll the document`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('#app > footer')).toBeAttached()

      const overflow = await page.evaluate(() => {
        const root = document.documentElement
        return root.scrollHeight - root.clientHeight
      })
      expect(overflow).toBe(0)
    })
  }
})
