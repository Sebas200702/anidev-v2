/**
 * E2E (browser): two themes are queued, reordered from the queue drawer with
 * the keyboard, and the reordered one plays right after the current track.
 *
 * @module e2e/ui/player-queue
 * @remarks
 * Uses the themes list of the `/showcase` playground (vanilla launchers: click
 * plays, Shift+click enqueues). The audio and the play log are answered by
 * route mocks, so the spec never depends on a music provider.
 */
import { expect, type Page, test } from '@playwright/test'

const THEMES = '/showcase?component=anime-music'
const MINI = '[data-mini-player]'
const DRAWER = '[data-queue-drawer]'

/** Short 8-bit mono silence, enough for a stable `<audio>`. */
const silentWav = () => {
  const rate = 4000
  const data = Buffer.alloc(rate * 60, 128)
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate, 28)
  header.writeUInt16LE(1, 32)
  header.writeUInt16LE(8, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

/** Track ids of the visible theme buttons, without duplicates. */
const listTrackIds = (page: Page) =>
  page.evaluate(() => {
    const ids = new Set<string>()
    for (const button of document.querySelectorAll<HTMLElement>(
      '[data-theme-play]'
    )) {
      if (button.getClientRects().length === 0) continue
      const id = /\/media\/music\/(\d+)\/audio/.exec(
        button.dataset.themePlay ?? ''
      )?.[1]
      if (id) ids.add(id)
    }
    return [...ids]
  })

/** Id of the track the shell's `<audio>` currently has loaded. */
const loadedTrackId = (page: Page) =>
  page.evaluate(
    () =>
      /\/media\/music\/(\d+)\/audio/.exec(
        document.querySelector<HTMLAudioElement>('[data-engine-surface] audio')
          ?.src ?? ''
      )?.[1]
  )

/** Whether the shell's audio element is playing. */
const isAudioPlaying = (page: Page) =>
  page.evaluate(() => {
    const audio = document.querySelector<HTMLAudioElement>(
      '[data-engine-surface] audio'
    )
    return audio !== null && !audio.paused && audio.readyState >= 3
  })

const themeButton = (page: Page, trackId: string) =>
  page
    .locator(`[data-theme-play*="/media/music/${trackId}/audio"]`)
    .and(page.locator(':visible'))
    .first()

test.describe('player queue', () => {
  test.beforeEach(async ({ page }) => {
    const wav = silentWav()
    // Range-capable, otherwise the element cannot seek near the end.
    await page.route('**/media/music/*/audio', (route) => {
      const range = /bytes=(d+)-(d*)/.exec(
        route.request().headers().range ?? ''
      )
      const headers = { 'accept-ranges': 'bytes' }
      if (!range)
        return route.fulfill({
          status: 200,
          headers,
          contentType: 'audio/wav',
          body: wav,
        })
      const start = Number(range[1])
      const end = range[2] ? Number(range[2]) : wav.length - 1
      return route.fulfill({
        status: 206,
        contentType: 'audio/wav',
        headers: {
          ...headers,
          'content-range': `bytes ${start}-${end}/${wav.length}`,
        },
        body: wav.subarray(start, end + 1),
      })
    })
    await page.route('**/api/music/*/play', (route) =>
      route.fulfill({ status: 204 })
    )
  })

  test('plays the reordered theme after the first one ends', async ({
    page,
  }) => {
    await page.goto(THEMES)
    const trackIds = await listTrackIds(page)
    const [first, second, third] = trackIds
    test.skip(third === undefined, 'needs three themes in the seeded anime')

    // A plain click plays the song and opens its page with the docked player.
    await themeButton(page, first).click()
    await expect(page).toHaveURL(new RegExp(`/music/${first}(/|$)`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect.poll(() => loadedTrackId(page)).toBe(first)

    // Back on the themes list the song continues as the mini-player.
    await page.goBack()
    await expect(page).toHaveURL(/component=anime-music/)
    await expect(page.locator(MINI)).toBeVisible()

    // The click queued the themes after it; asking for second and third
    // explicitly keeps one row each (no duplicates) in that order.
    await themeButton(page, second).click({ modifiers: ['Shift'] })
    await themeButton(page, third).click({ modifiers: ['Shift'] })

    await page.getByRole('button', { name: 'View queue' }).click()
    const drawer = page.locator(DRAWER)
    await expect(drawer).toBeVisible()
    const rows = drawer.locator('[data-queue-row]')
    await expect(rows).toHaveCount(trackIds.length)

    // Alt+Up on the third theme's row (grips only cover upcoming rows) moves it before the second one.
    const grips = drawer.locator('[data-queue-grip]')
    await grips.nth(1).focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect(drawer.locator('[aria-live="polite"]')).toContainText(
      `position 1 of ${trackIds.length - 1}`
    )
    await page.getByRole('button', { name: 'Close queue' }).click()

    // The current track ends: the moved theme (third) plays, not the second.
    await expect.poll(() => isAudioPlaying(page)).toBe(true)
    await page.evaluate(() => {
      const audio = document.querySelector<HTMLAudioElement>(
        '[data-engine-surface] audio'
      )
      if (audio) audio.currentTime = audio.duration - 0.4
    })
    await expect.poll(() => loadedTrackId(page)).toBe(third)
    await expect(page.locator(MINI)).toBeVisible()
  })
})
