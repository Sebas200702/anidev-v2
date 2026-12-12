/**
 * E2E (browser): an episode page plays through the persistent shell, stays in
 * the mini-player while navigating, re-docks on the way back and resumes.
 *
 * @module e2e/ui/player-episode
 * @remarks
 * Uses the seeded anime and its three episodes. The playback endpoint, the
 * stream and the skip times are answered by route mocks, so the spec never
 * depends on a provider: the source is a direct file (a silent wav the
 * `<video>` element can play), which exercises the same engine path as a
 * stream without needing an H.264 build.
 */
import { expect, type Page, test } from '@playwright/test'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const episodeUrl = (number: number) =>
  `/anime/${SEED_ANIME_MAL_ID}/episode/${number}`
const VIDEO = '[data-engine-surface] video'
const MINI = '[data-mini-player]'
const SIGNED = `/api/stream/101/9999999999/${'a'.repeat(64)}`

/** One minute of 8-bit mono silence. */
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

const playback = {
  data: {
    pending: false,
    playback: {
      sub: [
        {
          id: 101,
          provider: 'e2e',
          serverName: null,
          format: 'mp4',
          quality: '720p',
          priority: 1,
          url: SIGNED,
        },
      ],
      dub: [],
      subtitles: [],
      languages: [
        { kind: 'sub', language: 'es', label: 'Español', sources: [101] },
      ],
    },
  },
}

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
  test.beforeEach(async ({ page }) => {
    const wav = silentWav()
    await page.route('**/api/anime/*/episodes/*/playback', (route) =>
      route.fulfill({ json: playback })
    )
    await page.route('**/api/anime/*/episodes/*/skip-times*', (route) =>
      route.fulfill({ json: { data: { segments: [] } } })
    )
    // Like a real media server: ranges are honoured, so seeking works.
    await page.route('**/api/stream/**', (route) => {
      const range = /bytes=(\d+)-(\d*)/.exec(
        route.request().headers().range ?? ''
      )
      const start = range ? Number(range[1]) : 0
      const end = range?.[2] ? Number(range[2]) : wav.length - 1
      return route.fulfill({
        status: range ? 206 : 200,
        contentType: 'audio/wav',
        headers: {
          'accept-ranges': 'bytes',
          'content-range': `bytes ${start}-${end}/${wav.length}`,
        },
        body: wav.subarray(start, end + 1),
      })
    })
  })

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
