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
  test('switches to the dub through the matrix and remembers it for the anime', async ({
    page,
  }) => {
    await mockEpisodeApi(page, multiLanguagePlayback)
    await page.goto(episodeUrl(1))
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    expect((await state(page)).src).toContain('/api/stream/101.e2e.sub/')

    await page.getByRole('button', { name: /^SUB · / }).click()
    // Dubs need DUB mode: disabled, with the reason, while SUB is selected.
    await expect(
      page.getByRole('menuitemradio', { name: /English/ }).first()
    ).toBeVisible()
    await expect(page.getByText('Requiere modo DUB')).toBeVisible()
    await page.getByRole('button', { name: 'DUB' }).click()
    await expect
      .poll(async () => (await state(page)).src)
      .toContain('/api/stream/102.e2e.dub/')
    await expect(
      page.getByText('El doblaje no incluye subtítulos')
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /^DUB · EN/ })).toBeVisible()

    // A new visit to another episode of the same anime opens on the dub.
    await page.reload()
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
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
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect(page.getByText('¿Retomar en 00:30?')).toBeVisible()
    expect((await state(page)).isPlaying).toBe(false)

    await page.getByRole('button', { name: /Continuar/ }).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    expect((await state(page)).time).toBeGreaterThanOrEqual(29)
    await expect(page.getByText('¿Retomar en 00:30?')).toBeHidden()
  })

  test('plays the next episode through the queue when one ends', async ({
    page,
  }) => {
    await mockEpisodeApi(page, subOnlyPlayback)
    await page.goto(episodeUrl(1))
    await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    await page.evaluate(() => {
      const video = document.querySelector<HTMLVideoElement>(
        '[data-engine-surface] video'
      )
      if (video) video.currentTime = video.duration - 0.5
    })
    await expect(page.getByText(/Siguiente · Ep\. 2/)).toBeVisible()
    await page.getByRole('button', { name: /Reproducir ya/ }).click()

    // Through the queue the next episode is already the current one when its
    // page opens: the dock is active and playing, not offering "Reproducir aquí".
    await expect(page).toHaveURL(new RegExp(`${episodeUrl(2)}$`))
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await expect.poll(async () => (await state(page)).isPlaying).toBe(true)
    await expect(page.locator(VIDEO)).toHaveCount(1)
  })
})
