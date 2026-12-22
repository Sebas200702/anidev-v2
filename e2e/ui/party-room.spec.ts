/**
 * E2E (browser): two people share a room, opened from an episode.
 *
 * @module e2e/ui/party-room
 * @remarks
 * Each person has their own browser context (their own anonymous session) and
 * their own player over the mocked episode stream, so what the specs compare
 * is two real media elements following one room.
 */
import {
  type Browser,
  expect,
  type Locator,
  type Page,
  test,
} from '@playwright/test'
import { mockEpisodeApi, subOnlyPlayback } from '../fixtures/episode-media'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const EPISODE = `/anime/${SEED_ANIME_MAL_ID}/episode/1`

const newPerson = async (browser: Browser): Promise<Page> => {
  const page = await (await browser.newContext()).newPage()
  await mockEpisodeApi(page, subOnlyPlayback)
  return page
}

const readVideo = (page: Page) =>
  page.evaluate(() => {
    const video = document.querySelector<HTMLVideoElement>(
      '[data-engine-surface] video'
    )
    return { at: video?.currentTime ?? -1, isPaused: video?.paused ?? true }
  })

const bar = (page: Page): Locator =>
  page.locator('[data-player-dock-bar]:not([data-bar-placeholder])')

/** Resolves once this person follows the room live. */
const waitInside = (page: Page) =>
  // Phones and wide screens have their own place for it.
  expect(
    page.getByText(/^(In sync|Catching up)$/).filter({ visible: true })
  ).toBeVisible()

/** Plays an episode and turns the player into a room; returns its address. */
const openRoom = async (host: Page, name: string): Promise<string> => {
  await host.goto(EPISODE)
  await bar(host).getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await readVideo(host)).at).toBeGreaterThan(0.5)
  await bar(host).getByRole('button', { name: 'Watch together' }).click()
  await host.getByRole('link', { name: 'Open a room' }).click()
  await host.getByLabel('Room name').fill(name)
  await host.getByRole('button', { name: 'Open the room' }).click()
  await expect(host).toHaveURL(/\/party\/[A-Z2-9]{8}$/)
  await waitInside(host)
  return new URL(host.url()).pathname
}

const goIn = async (guest: Page, path: string) => {
  await guest.goto(path)
  await guest.getByRole('button', { name: /Go in/ }).click()
  await waitInside(guest)
}

test.describe('AniParty room', () => {
  test.setTimeout(60_000)

  test('a guest lands on the second of the host and asks before pausing', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Two of us')
    await expect.poll(async () => (await readVideo(host)).isPaused).toBe(false)

    const guest = await newPerson(browser)
    await goIn(guest, path)
    await expect.poll(async () => (await readVideo(guest)).isPaused).toBe(false)
    await expect
      .poll(async () => {
        const [here, there] = await Promise.all([
          readVideo(host),
          readVideo(guest),
        ])
        return Math.abs(here.at - there.at)
      })
      .toBeLessThan(0.5)

    // A listener asks; nothing stops until the host says yes.
    await bar(guest)
      .getByRole('button', { name: /^Pause/ })
      .click()
    await expect(guest.getByText('Waiting for an answer')).toBeVisible()
    expect((await readVideo(host)).isPaused).toBe(false)
    await host.getByRole('button', { name: 'Go ahead' }).click()
    for (const page of [host, guest])
      await expect.poll(async () => (await readVideo(page)).isPaused).toBe(true)
    const [here, there] = [await readVideo(host), await readVideo(guest)]
    expect(Math.abs(here.at - there.at)).toBeLessThan(0.1)
  })

  test('people talk, and the host decides who writes', async ({ browser }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Talkers')
    const guest = await newPerson(browser)
    await goIn(guest, path)

    const box = guest.getByRole('textbox', {
      name: 'Say something to the room',
    })
    await guest.getByRole('tab', { name: /Chat/ }).click()
    await box.fill('hello there')
    await box.press('Enter')
    await host.getByRole('tab', { name: /Chat/ }).click()
    await expect(host.getByText('hello there')).toBeVisible()

    await host.getByText('Who I pick').click()
    await expect(box).toBeHidden()
    await host.getByRole('switch').click()
    await expect(box).toBeVisible()
    await host.getByText('Off', { exact: true }).click()
    await expect(box).toBeHidden()
  })

  test('the host finds the way back from an episode page', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Wanderers')
    const guest = await newPerson(browser)
    await goIn(guest, path)

    await host.locator(`a[href^="/anime/${SEED_ANIME_MAL_ID}"]`).first().click()
    await expect(host).toHaveURL(/\/anime\//)
    if (!host.url().endsWith('/episode/1')) await host.goto(EPISODE)
    const back = bar(host).getByRole('link', {
      name: /Back to the room Wanderers/,
    })
    await expect(back).toBeVisible()

    // An ask made while the host is away still shows.
    await bar(guest)
      .getByRole('button', { name: /^Pause/ })
      .click()
    await expect(back).toContainText('1 waiting for you')
    await back.click()
    await expect(host).toHaveURL(new RegExp(`${path}$`))
    await host.getByRole('button', { name: 'Go ahead' }).click()
    await expect(host.getByRole('tab', { name: /People 2/ })).toBeVisible()
  })

  test('opening another episode puts it on for everybody', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Movers')
    const guest = await newPerson(browser)
    await goIn(guest, path)

    // A listener may not pick what plays: their page changes nothing.
    await guest.goto(EPISODE.replace(/1$/, '3'))
    await expect(
      guest.getByRole('link', { name: /Back to the room Movers/ })
    ).toBeVisible()
    await expect(
      host.getByRole('heading', { name: 'E2E Episode One' })
    ).toBeVisible()
    await guest.goto(path)

    await host.goto(EPISODE.replace(/1$/, '2'))
    await expect(
      guest.getByRole('heading', { name: 'E2E Episode Two' })
    ).toBeVisible()
    for (const page of [host, guest]) {
      await expect
        .poll(async () => (await readVideo(page)).at)
        .toBeGreaterThan(0.5)
      await expect(page.locator('video')).toHaveCount(1)
    }
  })

  test('the room goes on with someone else when the host leaves', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Handover')
    const guest = await newPerson(browser)
    await goIn(guest, path)

    await host.getByRole('button', { name: 'Leave', exact: true }).click()
    await host.getByRole('button', { name: /hosts$/ }).click()
    await expect(host).toHaveURL(/\/party(#.*)?$/)
    await expect(guest.getByText("You're the host now")).toBeVisible()
    await guest.getByRole('button', { name: 'Got it' }).click()

    await guest.getByRole('button', { name: 'Leave', exact: true }).click()
    await guest.getByRole('button', { name: 'Leave and close it' }).click()
    await expect(guest).toHaveURL(/\/party(#.*)?$/)
    await guest.goto(path)
    await expect(
      guest.getByText('This room is closed. Open another one')
    ).toBeVisible()
  })

  test('an unknown code comes back with a message', async ({ page }) => {
    await page.goto('/party')
    await page.getByLabel('Got a code?').fill('AAAA2222')
    await page.getByRole('button', { name: 'Join', exact: true }).click()
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page.getByLabel('Got a code?')).toHaveValue('AAAA2222')
  })
})
