/**
 * E2E (browser): the TV player driven only with the keys of a remote.
 *
 * @module e2e/ui/tv-player
 * @remarks
 * Playback is mocked (see `e2e/fixtures/episode-media.ts`); no step uses the
 * pointer.
 */
import { expect, type Page, test } from '@playwright/test'
import {
  mockEpisodeApi,
  multiLanguagePlayback,
  subOnlyPlayback,
} from '../fixtures/episode-media'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const DETAIL = `/tv/anime/${SEED_ANIME_MAL_ID}`
const player = (page: Page) => page.locator('[data-tv-player]')
const layer = (page: Page, name: string) =>
  expect(player(page)).toHaveAttribute('data-layer', name)

const video = (page: Page) =>
  page.evaluate(() => {
    const element = document.querySelector<HTMLVideoElement>(
      '[data-engine-surface] video'
    )
    return {
      isPlaying: element !== null && !element.paused && element.readyState >= 3,
      time: element?.currentTime ?? 0,
      src: element?.currentSrc ?? '',
    }
  })

/** From the anime page, as a viewer arrives: Enter on "Watch". */
const open = async (page: Page, playback: object = multiLanguagePlayback) => {
  await mockEpisodeApi(page, playback)
  await page.goto(DETAIL)
  await expect(
    page.getByRole('link', { name: 'Watch episode 1' })
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await page.waitForURL(`**${DETAIL}/episode/1`)
  await expect.poll(async () => (await video(page)).isPlaying).toBe(true)
}

test.use({ viewport: { width: 1920, height: 1080 } })

test.describe('TV player with a remote', () => {
  test('plays at once, hides the controls and pauses with Enter', async ({
    page,
  }) => {
    await open(page)
    await layer(page, 'controls')
    await page.keyboard.press('Escape')
    await layer(page, 'video')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await video(page)).isPlaying).toBe(false)
    await layer(page, 'controls')
    await expect(page.getByRole('button', { name: 'Play' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await video(page)).isPlaying).toBe(true)
  })

  test('seeks with left and right, once the viewer stops', async ({ page }) => {
    await open(page)
    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    const timeline = page.getByRole('slider', { name: 'Position' })
    await expect(timeline).toBeFocused()
    await expect.poll(async () => (await video(page)).time).toBeGreaterThan(29)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await video(page)).time).toBeLessThan(28)
  })

  test('changes the audio, and Back closes one layer at a time', async ({
    page,
  }) => {
    await open(page)
    await page.keyboard.press('ArrowRight')
    await expect(
      page.getByRole('button', { name: 'Next episode' })
    ).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await layer(page, 'settings')
    const audio = page.getByRole('radiogroup', { name: 'Audio' })
    await expect(audio.getByRole('radio', { checked: true })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect
      .poll(async () => (await video(page)).src)
      .toContain('/api/stream/102.e2e.dub/')
    await page.keyboard.press('Escape')
    await layer(page, 'controls')
    await expect(
      page.getByRole('button', { name: 'Audio and subtitles' })
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await layer(page, 'video')
    await page.keyboard.press('Escape')
    await page.waitForURL(`**${DETAIL}`)
    // "Continue" when enough was watched for the progress to be kept.
    await expect(
      page.getByRole('link', { name: /^(Watch|Continue) episode 1$/ })
    ).toBeFocused()
  })

  test('a browser that steps back in the history closes the settings', async ({
    page,
  }) => {
    await open(page)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await layer(page, 'settings')
    await page.goBack()
    await layer(page, 'controls')
    expect(new URL(page.url()).pathname).toBe(`${DETAIL}/episode/1`)
  })

  test('goes to the next episode and Back still leaves the player', async ({
    page,
  }) => {
    await open(page, subOnlyPlayback)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.waitForURL(`**${DETAIL}/episode/2`)
    await expect(player(page).getByText('E2E Episode Two')).toBeVisible()
    await expect.poll(async () => (await video(page)).isPlaying).toBe(true)
    await page.keyboard.press('Escape')
    await layer(page, 'video')
    await page.keyboard.press('Escape')
    await page.waitForURL(`**${DETAIL}`)
  })
})
