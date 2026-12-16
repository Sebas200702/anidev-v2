/**
 * E2E (browser): a docked music track switches between audio and video
 * without losing its position, shows karaoke lyrics in audio mode and offers
 * the versions of its sources.
 *
 * @module e2e/ui/player-music
 * @remarks
 * Needs no seeded rows: `/showcase?component=player-dock` hosts a dock for a
 * music item. Audio, video, sources, lyrics and the play log are answered by
 * route mocks; the "video" is the same silent WAV, which a `<video>` element
 * plays like any other media, so the spec never depends on a music provider
 * or on browser video codecs.
 */
import { expect, type Page, type Route, test } from '@playwright/test'

const DOCK = '/showcase?component=player-dock'

/** One minute of 8-bit mono silence, enough for a stable media element. */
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

/** Answers like the media proxy: byte ranges, so the element can seek. */
const serveWav = (wav: Buffer) => (route: Route) => {
  const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '')
  if (!range)
    return route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      headers: { 'accept-ranges': 'bytes' },
      body: wav,
    })
  const start = Number(range[1])
  const end = range[2] ? Number(range[2]) : wav.length - 1
  return route.fulfill({
    status: 206,
    contentType: 'audio/wav',
    headers: {
      'accept-ranges': 'bytes',
      'content-range': `bytes ${start}-${end}/${wav.length}`,
    },
    body: wav.subarray(start, end + 1),
  })
}

const SOURCES = [
  {
    provider: 'a',
    audioUrl: 'a',
    videoUrl: 'v',
    resolution: '720p',
    version: 1,
    versionId: 11,
  },
  {
    provider: 'a',
    audioUrl: 'a',
    videoUrl: 'v',
    resolution: '1080p',
    version: 1,
    versionId: 11,
  },
  {
    provider: 'a',
    audioUrl: 'a',
    videoUrl: 'v',
    resolution: '720p',
    version: 2,
    versionId: 12,
  },
]

const LYRICS = {
  data: {
    lyrics: {
      source: 'test',
      synced: true,
      aligned: true,
      lines: [
        { timeMs: 0, text: 'test line one', es: 'first test line' },
        { timeMs: 30_000, text: 'test line two' },
      ],
    },
    cutStatus: 'aligned',
  },
}

type Mode = 'audio' | 'video'

/** Opens a section of the settings aside from the gear of the dock bar. */
const openSetting = async (page: Page, row: RegExp) => {
  const aside = page.getByRole('dialog', { name: 'Settings' })
  if (!(await aside.isVisible()))
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await aside.getByRole('button', { name: row }).click()
  return aside
}

const readElement = (page: Page, mode: Mode) =>
  page.evaluate((tag) => {
    const element = document.querySelector<HTMLMediaElement>(
      `[data-engine-surface] ${tag}`
    )
    return element
      ? {
          isPlaying: !element.paused && element.readyState >= 3,
          time: element.currentTime,
          isHidden: element.hidden,
        }
      : undefined
  }, mode)

test.describe('music audio and video', () => {
  // At 1280px the showcase squeezes the dock beside the queue column and the
  // queue covers the bar's gear; a wide desktop gives the bar its full width.
  test.use({ viewport: { width: 1920, height: 1080 } })

  test.beforeEach(async ({ page }) => {
    const wav = silentWav()
    for (const kind of ['audio', 'video'])
      await page.route(`**/media/music/*/${kind}*`, serveWav(wav))
    await page.route('**/api/music/*/play', (route) =>
      route.fulfill({ status: 204 })
    )
    await page.route('**/api/music/*/sources', (route) =>
      route.fulfill({ json: { data: { sources: SOURCES }, status: 200 } })
    )
    await page.route('**/api/music/*/lyrics*', (route) =>
      route.fulfill({ json: LYRICS })
    )
  })

  test('switches to video and back keeping the position', async ({ page }) => {
    await page.goto(DOCK)
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect
      .poll(async () => (await readElement(page, 'audio'))?.isPlaying)
      .toBe(true)

    // Karaoke: the lyric view shows the lines over the artwork.
    await expect(page.getByText('test line one')).toBeVisible()

    await page.evaluate(() => {
      const audio = document.querySelector<HTMLAudioElement>(
        '[data-engine-surface] audio'
      )
      if (audio) audio.currentTime = 20
    })
    const aside = await openSetting(page, /^View as/)
    await aside.getByRole('radio', { name: /^Video/ }).click()

    await expect
      .poll(async () => (await readElement(page, 'video'))?.isPlaying)
      .toBe(true)
    const video = await readElement(page, 'video')
    expect(video?.time).toBeGreaterThanOrEqual(20)
    expect(video?.isHidden).toBe(false)
    await expect
      .poll(async () => (await readElement(page, 'audio'))?.isPlaying)
      .toBe(false)
    await expect(page.locator('[data-lyrics-stage]')).toBeHidden()

    await aside.getByRole('radio', { name: /^Audio/ }).click()
    await expect
      .poll(async () => (await readElement(page, 'audio'))?.isPlaying)
      .toBe(true)
    expect((await readElement(page, 'audio'))?.time).toBeGreaterThanOrEqual(20)
    await page.keyboard.press('Escape')
    await expect(aside).toBeHidden()
    await expect(page.locator('[data-lyrics-stage]')).toBeVisible()
  })

  test('lists the versions of the track and changes version', async ({
    page,
  }) => {
    const requested: string[] = []
    const serve = serveWav(silentWav())
    await page.route('**/media/music/*/audio*', (route) => {
      requested.push(route.request().url())
      return serve(route)
    })
    await page.goto(DOCK)
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect
      .poll(async () => (await readElement(page, 'audio'))?.isPlaying)
      .toBe(true)

    const aside = await openSetting(page, /^Version/)
    await expect(aside.getByRole('radio')).toHaveCount(2)
    await aside.getByRole('radio', { name: 'v2' }).click()
    await expect
      .poll(() => requested.some((url) => url.includes('version=2')))
      .toBe(true)
    await aside.getByRole('button', { name: 'Back' }).click()
    await expect(
      aside.getByRole('button', { name: /^Version\s*v2/ })
    ).toBeVisible()
  })
})
