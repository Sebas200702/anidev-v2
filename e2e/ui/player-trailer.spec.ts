/**
 * E2E (browser): a trailer opens in the persistent player without any request
 * to YouTube before the first play.
 *
 * @module e2e/ui/player-trailer
 * @remarks
 * Uses the `/showcase` trailer dock (a real `PlayerDock` whose item is a
 * fixture trailer with our own artwork). Every request is recorded; hosts of
 * YouTube and Google must stay absent until the play button is pressed, and
 * the embed itself is answered by a route stub so the spec never reaches the
 * network.
 */
import { expect, type Page, test } from '@playwright/test'

const DOCK = '/showcase?component=trailer-dock'
const YOUTUBE_HOST = /(youtube|youtube-nocookie|ytimg|googlevideo|google)\./

/** Records every request URL that targets YouTube or Google. */
const watchYouTube = (page: Page) => {
  const seen: string[] = []
  page.on('request', (request) => {
    if (YOUTUBE_HOST.test(`${new URL(request.url()).hostname}.`))
      seen.push(request.url())
  })
  return seen
}

test.describe('trailer in the player', () => {
  test('opens docked with our poster and talks to YouTube only after play', async ({
    page,
  }) => {
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>embed</title>',
      })
    )
    const seen = watchYouTube(page)

    await page.goto(DOCK)
    await expect(page.locator('[data-player-dock]')).toHaveAttribute(
      'data-state',
      'active'
    )
    const stage = page.locator('[data-trailer-stage]')
    await expect(stage).toBeVisible()
    await expect(
      stage.getByRole('button', { name: 'Reproducir tráiler' })
    ).toBeVisible()
    await expect(page.locator('[data-trailer-dock-bar]')).toContainText(
      'Privado: sin conexión con YouTube hasta que pulses reproducir'
    )
    await expect(page.locator('[data-engine-surface] iframe')).toHaveCount(0)
    expect(seen).toEqual([])

    await stage.getByRole('button', { name: 'Reproducir tráiler' }).click()

    const frame = page.locator('[data-engine-surface] iframe')
    await expect(frame).toHaveCount(1)
    await expect(frame).toHaveAttribute(
      'src',
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/tR8YH0G67Rk\?/
    )
    await expect.poll(() => seen.length).toBeGreaterThan(0)
    expect(seen.every((url) => url.includes('youtube-nocookie.com'))).toBe(true)
    // Our controls stay on top: the frame never receives pointer events.
    await expect(frame).toHaveCSS('pointer-events', 'none')
  })

  test('the link field validates a pasted YouTube link', async ({ page }) => {
    await page.goto(DOCK)
    const field = page.getByLabel('Enlace de YouTube')
    await field.fill('https://vimeo.com/123456')
    await expect(
      page.getByText('No parece un enlace de YouTube.')
    ).toBeVisible()
    await field.fill('https://youtu.be/aB3xY9kLm2Q?t=15')
    await expect(page.getByText('Empezar en 00:15')).toBeVisible()
    await page.getByRole('button', { name: 'Añadir a la cola' }).click()
    await expect(field).toHaveValue('')
  })
})
