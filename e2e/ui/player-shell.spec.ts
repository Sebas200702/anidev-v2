/**
 * E2E (browser): the persistent media shell keeps a theme playing across
 * routes, floats as the mini-player and re-docks when its dock is back.
 *
 * @module e2e/ui/player-shell
 * @remarks
 * Needs no seeded rows: `/showcase` hosts both a themes list (a vanilla
 * launcher, no dock) and a `PlayerDock` whose item the URL controls set to
 * the same track. The audio and the play log are answered by route mocks, so
 * the spec never depends on a music provider.
 */
import { expect, type Page, test } from '@playwright/test'

const THEMES = '/showcase?component=anime-music'
const DOCK = '/showcase?component=player-dock'

/** One minute of 8-bit mono silence, enough for a stable `<audio>`. */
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

/** Whether the shell's audio element is playing (the marked one when asked). */
const isAudioPlaying = (page: Page, isMarked = false) =>
  page.evaluate((marked) => {
    const audio = document.querySelector<HTMLAudioElement>(
      marked ? 'audio[data-probe]' : '[data-engine-surface] audio'
    )
    return audio !== null && !audio.paused && audio.readyState >= 3
  }, isMarked)

/** Undoes {@link openPlayground}: the playground, then the index. */
const goBackFromPlayground = async (page: Page) => {
  await page.goBack()
  await expect(page).toHaveURL(/\/showcase$/)
  await page.goBack()
}

const MINI = '[data-mini-player]'

/** Marks the shell's audio element so later checks prove it is the same one. */
const markAudio = (page: Page) =>
  page.evaluate(() =>
    document
      .querySelector('[data-engine-surface] audio')
      ?.setAttribute('data-probe', '1')
  )

/** Client-side navigation to a showcase playground through the index. */
const openPlayground = async (page: Page, slug: string) => {
  await page.getByRole('link', { name: /All components/ }).click()
  await page.locator(`a[href*="component=${slug}"]`).first().click()
  await expect(page).toHaveURL(new RegExp(`component=${slug}`))
}

test.describe('persistent media shell', () => {
  test.beforeEach(async ({ page }) => {
    const wav = silentWav()
    await page.route('**/media/music/*/audio', (route) =>
      route.fulfill({ status: 200, contentType: 'audio/wav', body: wav })
    )
    await page.route('**/api/music/*/play', (route) =>
      route.fulfill({ status: 204 })
    )
  })

  test('a theme card opens the docked player, Back floats it as the mini', async ({
    page,
  }) => {
    await page.goto(THEMES)
    const themePlay = page.locator('[data-theme-play]').first()
    const trackId = /\/media\/music\/(\d+)\/audio/.exec(
      (await themePlay.getAttribute('data-theme-play')) ?? ''
    )?.[1]
    expect(trackId).toBeDefined()
    await themePlay.click()

    // The card is a link to the song page: big player docked, no mini.
    await expect(page).toHaveURL(new RegExp(`/music/${trackId}(/|$)`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect(page.locator(MINI)).toBeHidden()
    await expect.poll(() => isAudioPlaying(page)).toBe(true)
    await markAudio(page)

    // Back to the list: same element keeps playing, now as the mini-player.
    await page.goBack()
    await expect(page).toHaveURL(/component=anime-music/)
    await expect(page.locator(MINI)).toBeVisible()
    await expect.poll(() => isAudioPlaying(page, true)).toBe(true)

    // The mini's expand button returns to the song's page, still playing.
    await page.getByRole('button', { name: 'Expand player' }).click()
    await expect(page).toHaveURL(new RegExp(`/music/${trackId}(/|$)`))
    await expect(page.locator(MINI)).toBeHidden()
    await expect.poll(() => isAudioPlaying(page, true)).toBe(true)
  })

  test('floats away from a dock and re-docks when coming back', async ({
    page,
  }) => {
    // The playground loads live data, so the track id comes from the page.
    await page.goto(THEMES)
    const source =
      (await page
        .locator('[data-theme-play]')
        .first()
        .getAttribute('data-theme-play')) ?? ''
    const trackId = /\/media\/music\/(\d+)\/audio/.exec(source)?.[1]
    expect(trackId).toBeDefined()

    await page.goto(
      `${DOCK}&item.resourceId=music:${trackId}&item.payload.musicId=${trackId}`
    )
    const dock = page.locator('[data-player-dock]')
    await expect(dock).toHaveAttribute('data-state', 'active')
    await expect(page.locator(MINI)).toBeHidden()
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect.poll(() => isAudioPlaying(page)).toBe(true)
    await markAudio(page)

    await openPlayground(page, 'queue-column')
    await expect(page.locator(MINI)).toBeVisible()
    await expect.poll(() => isAudioPlaying(page, true)).toBe(true)

    await goBackFromPlayground(page)
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect(page.locator(MINI)).toBeHidden()
    await expect(page.locator('[data-audio-dock-bar]')).toBeVisible()
    await expect.poll(() => isAudioPlaying(page, true)).toBe(true)
  })
})
