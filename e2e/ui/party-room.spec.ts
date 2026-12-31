/**
 * E2E (browser): two people share a room, opened from an episode.
 *
 * @module e2e/ui/party-room
 * @remarks
 * Each person has their own browser context (their own account) and
 * their own player over the mocked episode stream, so what the specs compare
 * is two real media elements following one room.
 */
import { randomUUID } from 'node:crypto'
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
  const context = await browser.newContext()
  // Rooms take an account. Its own address, so the sign-up limit is not shared.
  const id = randomUUID()
  const [a, b] = Buffer.from(id.slice(0, 4), 'hex')
  const registered = await context.request.post('/api/auth/register', {
    data: {
      email: `party-${id}@example.test`,
      password: randomUUID(),
      name: 'E2E',
    },
    headers: { 'x-forwarded-for': `10.9.${a}.${b}` },
  })
  expect(registered.ok()).toBeTruthy()
  const page = await context.newPage()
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
  // Two real players per test: the longest needs over 45 s on a loaded runner.
  test.setTimeout(90_000)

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

  test('the room stream runs over a WebSocket and chat reaches the host through it', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const sockets: string[] = []
    const eventSources: string[] = []
    host.on('websocket', (socket) => sockets.push(socket.url()))
    host.on('request', (request) => {
      if (request.url().endsWith('/events')) eventSources.push(request.url())
    })
    const path = await openRoom(host, 'Over a socket')
    const code = path.split('/').at(-1)
    expect(sockets).toContainEqual(expect.stringMatching(/^ws:.*\/ws$/))
    expect(sockets.some((url) => url.includes(`/${code}/ws`))).toBe(true)
    expect(eventSources).toEqual([])

    const guest = await newPerson(browser)
    await goIn(guest, path)
    await guest.getByRole('tab', { name: /Chat/ }).click()
    const box = guest.getByRole('textbox', {
      name: 'Say something to the room',
    })
    await box.fill('over the wire')
    await box.press('Enter')
    await host.getByRole('tab', { name: /Chat/ }).click()
    await expect(host.getByText('over the wire')).toBeVisible()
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

  test('a playback page leads to the room and changes it for everybody', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Movers')
    const guest = await newPerson(browser)
    await goIn(guest, path)

    // A listener may not pick what plays: it says so and nothing changes.
    await guest.goto(EPISODE.replace(/1$/, '3'))
    await expect(guest).toHaveURL(new RegExp(`${path}$`))
    await expect(
      guest.getByRole('heading', { name: 'Pick what plays' })
    ).toBeVisible()
    await expect(
      host.getByRole('heading', { name: 'E2E Episode One' })
    ).toBeVisible()

    await host.goto(EPISODE.replace(/1$/, '2'))
    await expect(host).toHaveURL(new RegExp(`${path}$`))
    for (const page of [host, guest]) {
      await expect(
        page.getByRole('heading', { name: 'E2E Episode Two' })
      ).toBeVisible()
      await expect
        .poll(async () => (await readVideo(page)).at)
        .toBeGreaterThan(0.5)
      await expect(page.locator('video')).toHaveCount(1)
    }
  })

  test('closing the floating player leaves the room', async ({ browser }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Leavers')
    const guest = await newPerson(browser)
    await goIn(guest, path)
    await expect(host.getByRole('tab', { name: /People 2/ })).toBeVisible()

    await guest.locator('a[href="/party"]').first().click()
    await expect(guest).toHaveURL(/\/party$/)
    await guest
      .getByRole('button', { name: 'Leave the party' })
      .filter({ visible: true })
      .first()
      .click()
    const ask = guest.getByRole('dialog', { name: 'Leave the room?' })
    await ask.getByRole('button', { name: 'Leave', exact: true }).click()
    await expect(host.getByRole('tab', { name: /People 1/ })).toBeVisible()
    await expect(guest.locator('[data-engine-surface]:visible')).toHaveCount(0)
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

  test('going to another room asks before leaving this one', async ({
    browser,
  }) => {
    const host = await newPerson(browser)
    const other = await openRoom(host, 'Over there')
    const guest = await newPerson(browser)
    const own = await openRoom(guest, 'Over here')
    const ask = guest.getByRole('dialog', { name: 'Leave the room?' })

    // Opening a room: staying leaves no new one behind.
    const created: string[] = []
    guest.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/party-rooms'))
        created.push(request.url())
    })
    await guest.locator('a[href="/party"]').first().click()
    await guest
      .getByRole('button', { name: 'Open a room' })
      .filter({ visible: true })
      .first()
      .click()
    await guest.getByLabel('Room name').fill('Another one')
    await guest.getByRole('button', { name: 'Open the room' }).click()
    await ask.getByRole('button', { name: 'Stay' }).click()
    expect(created).toEqual([])
    await guest.keyboard.press('Escape')

    // Entering one: staying goes back to theirs.
    await guest.getByLabel('Got a code?').fill(other.split('/').at(-1) ?? '')
    await guest.getByRole('button', { name: 'Join', exact: true }).click()
    await guest.getByRole('button', { name: /Go in/ }).click()
    await ask.getByRole('button', { name: 'Stay' }).click()
    await expect(guest).toHaveURL(new RegExp(`${own}$`))
    await waitInside(guest)

    await guest.locator('a[href="/party"]').first().click()
    await guest.getByLabel('Got a code?').fill(other.split('/').at(-1) ?? '')
    await guest.getByRole('button', { name: 'Join', exact: true }).click()
    await ask.getByRole('button', { name: /^Leave/ }).click()
    await expect(guest).toHaveURL(new RegExp(`${other}$`))
    await waitInside(guest)
    await expect(host.getByRole('tab', { name: /People 2/ })).toBeVisible()
  })

  test('a guest is asked to sign in instead of going in', async ({
    browser,
    page,
  }) => {
    const host = await newPerson(browser)
    const path = await openRoom(host, 'Members only')
    await page.goto(path)
    await expect(page.getByRole('button', { name: /Go in/ })).toHaveCount(0)
    for (const name of ['Create account', 'Sign in'])
      await expect(page.getByRole('link', { name })).toHaveAttribute(
        'href',
        new RegExp(encodeURIComponent(path))
      )
    await page.goto('/party')
    await page.getByLabel('Got a code?').fill(path.split('/').at(-1) ?? '')
    await page.getByRole('button', { name: 'Join', exact: true }).click()
    await expect(page).toHaveURL(/\/register\?callbackURL=%2Fparty%2F/)
    await page.goto('/party#create')
    await expect(
      page.getByRole('dialog').getByRole('link', { name: 'Sign in' })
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
