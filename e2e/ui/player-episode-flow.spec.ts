/**
 * E2E (browser): language switch, ask-to-resume and the next-episode flow of
 * the persistent episode player.
 *
 * @module e2e/ui/player-episode-flow
 * @remarks
 * Uses the seeded anime and its three episodes; playback is mocked (see
 * `e2e/fixtures/episode-media.ts`).
 */
import { expect, type Page, test } from '@playwright/test'
import {
  mockEpisodeApi,
  multiLanguagePlayback,
  subOnlyPlayback,
} from '../fixtures/episode-media'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const episodeUrl = (number: number) =>
  `/anime/${SEED_ANIME_MAL_ID}/episode/${number}`
const VIDEO = '[data-engine-surface] video'

/** The docked bar's Play: the frame's centered Play is a second, same-named button. */
const dockPlay = (page: Page) =>
  page
    .locator('[data-episode-dock-bar]')
    .getByRole('button', { name: 'Play', exact: true })

const state = (page: Page) =>
  page.evaluate(() => {
    const video = document.querySelector<HTMLVideoElement>(
      '[data-engine-surface] video'
    )
    return {
      isPlaying: video !== null && !video.paused && video.readyState >= 3,
      isPaused: video?.paused ?? true,
      time: video?.currentTime ?? 0,
      src: video?.currentSrc ?? '',
    }
  })

const setPrefs = (page: Page, value: object) =>
  page.addInitScript(
    ([key, json]) => localStorage.setItem(key as string, json as string),
    ['anidev:player:prefs', JSON.stringify(value)]
  )

test.describe('episode languages, resume and next episode', () => {
  test('switches to the dub through the settings aside and remembers it for the anime', async ({
    page,
  }) => {
    await mockEpisodeApi(page, multiLanguagePlayback)
    await page.goto(episodeUrl(1))
    await dockPlay(page).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    expect((await state(page)).src).toContain('/api/stream/101.e2e.sub/')

    await page
      .locator('[data-episode-dock-bar]')
      .getByRole('button', { name: 'Settings', exact: true })
      .click()
    const aside = page.getByRole('dialog', { name: 'Settings' })
    await aside.getByRole('button', { name: /^Audio and subtitles/ }).click()
    await aside
      .getByRole('radiogroup', { name: 'Audio' })
      .getByRole('radio', { name: /English/ })
      .click()
    await expect
      .poll(async () => (await state(page)).src)
      .toContain('/api/stream/102.e2e.dub/')
    // A dub has no subtitles: Off is the only, locked, choice and says why.
    await expect(aside.getByText('The dub has no subtitles')).toBeVisible()
    await aside.getByRole('button', { name: 'Back' }).click()
    await expect(
      aside.getByRole('button', { name: /Audio and subtitles.*English · Off/ })
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(aside).toBeHidden()

    // A new visit to another episode of the same anime opens on the dub.
    await page.reload()
    await dockPlay(page).click()
    await expect
      .poll(async () => (await state(page)).src)
      .toContain('/api/stream/102.e2e.dub/')
  })

  test('asks before resuming: the video waits for the answer', async ({
    page,
  }) => {
    await mockEpisodeApi(page, subOnlyPlayback)
    await setPrefs(page, { video: { resume: 'ask' } })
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
    await expect(page.getByText('Resume at 00:30?')).toBeVisible()
    expect((await state(page)).isPlaying).toBe(false)

    await page.getByRole('button', { name: /^Continue · / }).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    expect((await state(page)).time).toBeGreaterThanOrEqual(29)
    await expect(page.getByText('Resume at 00:30?')).toBeHidden()
  })

  test('plays the next episode through the queue when one ends', async ({
    page,
  }) => {
    await mockEpisodeApi(page, subOnlyPlayback)
    await page.goto(episodeUrl(1))
    await dockPlay(page).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    await page.evaluate(() => {
      const video = document.querySelector<HTMLVideoElement>(
        '[data-engine-surface] video'
      )
      if (video) video.currentTime = video.duration - 0.5
    })
    await expect(page.getByText(/Next · Ep\. 2/)).toBeVisible()
    await page.getByRole('button', { name: /Play now/ }).click()

    // Through the queue the next episode is already the current one when its
    // page opens: the dock is active and playing, not showing the play overlay.
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(2)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    await expect(page.locator(VIDEO)).toHaveCount(1)
  })
})
