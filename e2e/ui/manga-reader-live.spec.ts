/**
 * E2E (browser, live): every page image of a manga chapter must decode.
 *
 * @module e2e/ui/manga-reader-live
 * @remarks
 * Needs a server wired to the real provider service, so it only runs when
 * `E2E_LIVE_BASE_URL` is set (e.g. `E2E_LIVE_BASE_URL=http://localhost:4321`);
 * the hermetic CI stack has no scraper and skips it. For each manga, language
 * and provider it picks one chapter, opens the reader, scrolls the whole strip
 * (images are lazy) and asserts that no `<img>` ends up broken. The signal is
 * `naturalWidth > 0` — an HTTP 200 with a truncated body still looks fine in
 * the network log but renders as a broken image. Each chapter is read
 * {@link PASSES} times because the failures it hunts are intermittent.
 */
import { expect, type Page, test } from '@playwright/test'

const LIVE = Boolean(process.env.E2E_LIVE_BASE_URL)
const MANGA_IDS = (process.env.E2E_MANGA_IDS ?? '13').split(',').map(Number)
const PASSES = Number(process.env.E2E_MANGA_PASSES ?? 3)
/** Chapters inspected per (manga, language) to find one per provider. */
const SCAN_LIMIT = 80
/** Skips the newest chapters so reruns hit cold ones (`E2E_MANGA_OFFSET`). */
/** Pause between chapters, so the providers' CDNs do not rate-limit the run. */
const PAUSE_MS = Number(process.env.E2E_MANGA_PAUSE_MS ?? 2000)
/** How long a broken image may take to recover through the silent retry. */
const RECOVERY_MS = 60_000
/** Deliberate throttle, not a wait on page state: nothing observable to poll. */
const throttle = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))
const OFFSET = Number(process.env.E2E_MANGA_OFFSET ?? 0)

interface Chapter {
  id: number
  number: number
  language: string
  providers: string[]
}

/** Switches the shell reader to the continuous strip so every page renders. */
const openStrip = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: /^(RTL|LTR|VERT)$/i }).click()
  await page.getByRole('menuitemradio', { name: 'Vertical continuo' }).click()
  await page.keyboard.press('Escape')
  await page
    .locator('[data-manga-scroll] img')
    .first()
    .waitFor({ timeout: 30_000 })
    .catch(() => undefined)
}

const scrollWholeStrip = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    const strip = document.querySelector('[data-manga-scroll]')
    if (!strip) return
    const step = Math.max(400, strip.clientHeight - 100)
    for (let y = 0; y <= strip.scrollHeight; y += step) {
      strip.scrollTo(0, y)
      await new Promise((done) => setTimeout(done, 250))
    }
  })
}

const brokenImages = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLImageElement>('[data-manga-scroll] img')]
      .filter((image) => !image.complete || image.naturalWidth === 0)
      .map((image) => image.alt)
  )

test.describe('manga reader images (live)', () => {
  test.beforeEach(({ baseURL: _baseURL }, testInfo) => {
    testInfo.skip(!LIVE, 'set E2E_LIVE_BASE_URL to run against a real scraper')
  })
  test.setTimeout(600_000)

  for (const malId of MANGA_IDS) {
    test(`manga ${malId}: no broken page images per provider`, async ({
      page,
      request,
    }) => {
      // Trigger the silent refresh and wait for chapters to be stored.
      await page.goto(`/manga/${malId}`)
      // The page waits a bounded time; slower providers finish afterwards.
      let languages: string[] = []
      await expect
        .poll(
          async () => {
            const summary = await (
              await request.get(`/api/manga/${malId}/chapters`)
            ).json()
            languages = summary.data.languages.map(
              (entry: { language: string }) => entry.language
            )
            return languages.length
          },
          { timeout: 60_000, intervals: [2000] }
        )
        .toBeGreaterThan(0)

      const failures: string[] = []
      for (const language of languages) {
        const { data } = await (
          await request.get(`/api/manga/${malId}/chapters?lang=${language}`)
        ).json()
        const byProvider = new Map<string, Chapter>()
        for (const chapter of (data.chapters as Chapter[]).slice(
          OFFSET,
          OFFSET + SCAN_LIMIT
        )) {
          const [provider] = chapter.providers
          if (provider && !byProvider.has(provider)) {
            byProvider.set(provider, chapter)
          }
        }
        for (const [provider, chapter] of byProvider) {
          for (let pass = 1; pass <= PASSES; pass += 1) {
            await page.goto(`/manga/${malId}/chapter/${chapter.id}`)
            await openStrip(page)
            const total = await page.locator('[data-manga-scroll] img').count()
            await scrollWholeStrip(page)
            // Transient upstream failures (e.g. a CDN 429) must heal through
            // the reader's silent retry; anything still broken then is a bug.
            await page
              .waitForFunction(
                () =>
                  [
                    ...document.querySelectorAll<HTMLImageElement>(
                      '[data-manga-scroll] img'
                    ),
                  ].every((image) => image.complete && image.naturalWidth > 0),
                undefined,
                { timeout: RECOVERY_MS }
              )
              .catch(() => undefined)
            const broken = await brokenImages(page)
            await throttle(PAUSE_MS)
            if (total === 0 || broken.length > 0) {
              failures.push(
                `${language}/${provider} ch.${chapter.number} pass ${pass}: ` +
                  (total === 0 ? 'no pages' : `broken ${broken.join(', ')}`)
              )
            }
          }
        }
      }
      expect(failures, failures.join('\n')).toEqual([])
    })
  }
})
