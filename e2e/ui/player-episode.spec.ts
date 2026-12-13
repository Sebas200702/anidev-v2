/**
 * E2E (browser): an episode page plays through the persistent shell, stays in
 * the mini-player while navigating, re-docks on the way back and resumes.
 *
 * @module e2e/ui/player-episode
 * @remarks
 * Uses the seeded anime and its three episodes. The playback endpoint, the
 * stream and the skip times are answered by route mocks
 * (`e2e/fixtures/episode-media.ts`), so the spec never depends on a provider.
 */
import { expect, type Page, test } from '@playwright/test'
import { mockEpisodeApi, subOnlyPlayback } from '../fixtures/episode-media'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const episodeUrl = (number: number) =>
  `/anime/${SEED_ANIME_MAL_ID}/episode/${number}`
const VIDEO = '[data-engine-surface] video'
const MINI = '[data-mini-player]'

const isPlaying = (page: Page, isMarked = false) =>
  page.evaluate((marked) => {
    const video = document.querySelector<HTMLVideoElement>(
      marked ? 'video[data-probe]' : '[data-engine-surface] video'
    )
    return video !== null && !video.paused && video.readyState >= 3
  }, isMarked)

const currentTime = (page: Page) =>
  page.evaluate(
    () =>
      document.querySelector<HTMLVideoElement>('[data-engine-surface] video')
        ?.currentTime ?? 0
  )

test.describe('episode in the persistent shell', () => {
  test.beforeEach(({ page }) => mockEpisodeApi(page, subOnlyPlayback))

  test('plays docked, floats while navigating and re-docks', async ({
    page,
  }) => {
    await page.goto(episodeUrl(1))
    const dock = page.locator('[data-player-dock]')
    // An idle dock loads its episode paused; the hero button starts it.
    await expect(dock).toHaveAttribute('data-state', 'active')
    await expect(page.locator('[data-episode-dock-bar]')).toBeVisible()
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect.poll(() => isPlaying(page)).toBe(true)
    await page.evaluate(() =>
      document
        .querySelector('[data-engine-surface] video')
        ?.setAttribute('data-probe', '1')
    )

    // The header link is a client-side navigation to another episode: its dock
    // offers "Reproducir aquí" and episode 1 keeps playing in the mini.
    await page.getByRole('link', { name: /Next/ }).first().click()
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(2)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'other'
    )
    await expect(page.locator(MINI)).toBeVisible()
    await expect.poll(() => isPlaying(page, true)).toBe(true)

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(1)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect(page.locator(MINI)).toBeHidden()
    await expect(page.locator('[data-episode-dock-bar]')).toBeVisible()
    await expect.poll(() => isPlaying(page, true)).toBe(true)
  })

  test('resumes from the local progress and offers to start over', async ({
    page,
  }) => {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key as string, value as string),
      [
        'anidev:player:progress',
        JSON.stringify({
          [`${SEED_ANIME_MAL_ID}:2`]: {
            seconds: 30,
            duration: 60,
            updatedAt: Date.now(),
          },
        }),
      ]
    )
    await page.goto(episodeUrl(2))
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect.poll(() => isPlaying(page)).toBe(true)
    await expect.poll(() => currentTime(page)).toBeGreaterThanOrEqual(29)

    const restart = page.getByRole('button', { name: 'Desde el inicio' })
    await expect(restart).toBeVisible()
    await restart.click()
    await expect.poll(() => currentTime(page)).toBeLessThan(10)
    await expect(page.locator(VIDEO)).toHaveCount(1)
  })

  test('keyboard shortcuts work inside the player only', async ({ page }) => {
    await page.goto(episodeUrl(1))
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect.poll(() => isPlaying(page)).toBe(true)

    // Focus a control inside the player, then press K: it pauses.
    await page.getByRole('button', { name: 'Pausar', exact: true }).focus()
    await page.keyboard.press('k')
    await expect.poll(() => isPlaying(page)).toBe(false)
    await page.keyboard.press('k')
    await expect.poll(() => isPlaying(page)).toBe(true)
  })
})
