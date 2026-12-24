/**
 * E2E (browser): an episode page plays through the persistent shell, stays in
 * the mini-player on pages without a dock and is replaced by the next
 * episode's item when navigating between docks.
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

/** The docked bar's Play: the frame's centered Play is a second, same-named button. */
const dockPlay = (page: Page) =>
  page
    .locator('[data-episode-dock-bar]')
    .getByRole('button', { name: 'Play', exact: true })

const isPlaying = (page: Page) =>
  page.evaluate(() => {
    const video = document.querySelector<HTMLVideoElement>(
      '[data-engine-surface] video'
    )
    return video !== null && !video.paused && video.readyState >= 3
  })

const currentTime = (page: Page) =>
  page.evaluate(
    () =>
      document.querySelector<HTMLVideoElement>('[data-engine-surface] video')
        ?.currentTime ?? 0
  )

test.describe('episode in the persistent shell', () => {
  test.beforeEach(({ page }) => mockEpisodeApi(page, subOnlyPlayback))

  test('plays docked and is replaced by the next episode item', async ({
    page,
  }) => {
    await page.goto(episodeUrl(1))
    const dock = page.locator('[data-player-dock]')
    // An idle dock loads its episode paused; the hero button starts it.
    await expect(dock).toHaveAttribute('data-state', 'active')
    await expect(page.locator('[data-episode-dock-bar]')).toBeVisible()
    await dockPlay(page).click()
    await expect.poll(() => isPlaying(page)).toBe(true)

    // The header link is a client-side navigation to another episode: the
    // page's item replaces the current one in the docked frame, and no
    // mini-player remains. An episode of the same anime keeps playing.
    await page.getByRole('link', { name: /Next/ }).first().click()
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(2)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect(page.locator(MINI)).toBeHidden()
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0)
    await expect.poll(() => isPlaying(page)).toBe(true)
    await expect(page.locator(VIDEO)).toHaveCount(1)

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(1)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect(page.locator(MINI)).toBeHidden()
    await expect(page.locator('[data-episode-dock-bar]')).toBeVisible()
    await expect(page.locator(VIDEO)).toHaveCount(1)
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
    await dockPlay(page).click()
    await expect.poll(() => isPlaying(page)).toBe(true)
    await expect.poll(() => currentTime(page)).toBeGreaterThanOrEqual(29)

    const restart = page.getByRole('button', { name: 'Start over' })
    await expect(restart).toBeVisible()
    await restart.click()
    await expect.poll(() => currentTime(page)).toBeLessThan(10)
    await expect(page.locator(VIDEO)).toHaveCount(1)
  })

  test('keyboard shortcuts work in the player or with nothing focused', async ({
    page,
  }) => {
    await page.goto(episodeUrl(1))
    await dockPlay(page).click()
    await expect.poll(() => isPlaying(page)).toBe(true)

    // Focus the player region itself (not a control that owns Space): Space
    // is the default play/pause key and must not scroll the page.
    const region = page.locator('[data-player-region]').first()
    await region.evaluate((element) => {
      element.setAttribute('tabindex', '-1')
      ;(element as HTMLElement).focus()
    })
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('Space')
    await expect.poll(() => isPlaying(page)).toBe(false)
    await page.keyboard.press('Space')
    await expect.poll(() => isPlaying(page)).toBe(true)
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)

    // Nothing focused on the player's page: the keys are still the player's.
    await page.evaluate(() =>
      (document.activeElement as HTMLElement | null)?.blur()
    )
    await page.keyboard.press('Space')
    await expect.poll(() => isPlaying(page)).toBe(false)
    await page.keyboard.press('Space')
    await expect.poll(() => isPlaying(page)).toBe(true)

    // Focus on another control of the page: nothing toggles.
    await page.locator('header a').first().focus()
    await page.keyboard.press('Space')
    // Let the key event and two frames settle before asserting nothing moved.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    )
    expect(await isPlaying(page)).toBe(true)
  })
})
