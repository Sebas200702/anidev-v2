/**
 * E2E (browser): someone joins a room whose playback is already running.
 *
 * @module e2e/ui/party-late-join
 * @remarks
 * Person B's media server is slow (every stream response waits), so each seek
 * costs real buffering. The specs sample both players twice a second and check
 * that B converges on A and that nobody restarts the room.
 */
import { randomUUID } from 'node:crypto'
import {
  type Browser,
  expect,
  type Page,
  test,
  type TestInfo,
} from '@playwright/test'
import { mockEpisodeApi, subOnlyPlayback } from '../fixtures/episode-media'
import { SEED_ANIME_MAL_ID } from '../fixtures/seed-data'

const EPISODE = `/anime/${SEED_ANIME_MAL_ID}/episode/1`
/** Longer than any run, so the queue never reaches its end. */
const MEDIA = { seconds: 240 }
const SLOW_MS = 1800
/** About 8 s of the silent file per answer. */
const CHUNK = 32_000
const SAMPLE_MS = 500

const MEDIA_EVENTS = ['seeking', 'seeked', 'waiting', 'playing', 'emptied']

const newPerson = async (browser: Browser, delayMs = 0): Promise<Page> => {
  const context = await browser.newContext()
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
  await page.addInitScript((names: string[]) => {
    const log: { t: number; type: string; at: number }[] = []
    ;(window as unknown as { __media: typeof log }).__media = log
    for (const type of names)
      document.addEventListener(
        type,
        (event) => {
          const video = event.target as HTMLVideoElement
          log.push({
            t: Math.round(performance.now()),
            type,
            at: Number((video.currentTime ?? -1).toFixed(2)),
          })
        },
        true
      )
  }, MEDIA_EVENTS)
  await mockEpisodeApi(page, subOnlyPlayback, {
    ...MEDIA,
    delayMs,
    ...(delayMs && { chunkBytes: CHUNK }),
  })
  return page
}

interface Sample {
  t: number
  at: number
  paused: boolean
  item: string
  url: string
  sync: string
  events: string[]
}

const read = (page: Page): Promise<Sample | null> =>
  page
    .evaluate(() => {
      const video = document.querySelector<HTMLVideoElement>(
        '[data-engine-surface] video'
      )
      const heading = [...document.querySelectorAll('h1,h2,h3')]
        .map((node) => node.textContent?.trim() ?? '')
        .find((text) => /^E2E Episode/.test(text))
      // biome-ignore lint/performance/useDomNodeTextContent: only what is visible counts
      const shown = document.body.innerText
      const sync = /\b(In sync|Catching up)\b/i.exec(shown)?.[1]
      const store = window as unknown as {
        __media: { t: number; type: string; at: number }[]
      }
      const events = store.__media
        .splice(0)
        .map((event) => `${event.type}@${event.at}`)
      return {
        t: Date.now(),
        at: video?.currentTime ?? -1,
        paused: video?.paused ?? true,
        item: heading ?? '-',
        url: location.pathname,
        sync: sync ?? '-',
        events,
      }
    })
    .catch(() => null)

interface Row {
  s: number
  a: Sample | null
  b: Sample | null
}

/** Samples both pages until `ms` have passed. */
const sample = async (a: Page, b: Page, ms: number): Promise<Row[]> => {
  const rows: Row[] = []
  const start = Date.now()
  while (Date.now() - start < ms) {
    const [x, y] = await Promise.all([read(a), read(b)])
    rows.push({
      s: Number(((Date.now() - start) / 1000).toFixed(1)),
      a: x,
      b: y,
    })
    await a.waitForTimeout(SAMPLE_MS)
  }
  return rows
}

const bar = (page: Page) =>
  page.locator('[data-player-dock-bar]:not([data-bar-placeholder])')

const waitInside = (page: Page) =>
  expect(
    page.getByText(/^(In sync|Catching up)$/).filter({ visible: true })
  ).toBeVisible()

const openRoom = async (host: Page): Promise<string> => {
  await host.goto(EPISODE)
  await bar(host).getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(async () => (await read(host))?.at ?? 0)
    .toBeGreaterThan(0.5)
  await bar(host).getByRole('button', { name: 'Watch together' }).click()
  await host.getByRole('link', { name: 'Open a room' }).click()
  await host.getByLabel('Room name').fill('Late joiners')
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

const summarize = (rows: Row[]): string => {
  const lines = rows.map(({ s, a, b }) => {
    const gap = a && b ? (a.at - b.at).toFixed(1) : '?'
    const ev = b?.events.length ? ` B:[${b.events.join(' ')}]` : ''
    const evA = a?.events.length ? ` A:[${a.events.join(' ')}]` : ''
    let flag = '?'
    if (b) flag = b.paused ? 'P' : 'p'
    return `${String(s).padStart(5)}s A=${a?.at.toFixed(1)} B=${b?.at.toFixed(1)}${flag} gap=${gap} ${a?.sync}/${b?.sync} A:${a?.item} B:${b?.item} ${b?.url}${ev}${evA}`
  })
  return lines.join('\n')
}

const attach = async (info: TestInfo, name: string, rows: Row[]) => {
  const body = summarize(rows)
  console.log(`--- ${name} ---\n${body}`)
  await info.attach(name, { body, contentType: 'text/plain' })
}

const seeks = (rows: Row[]) =>
  rows.flatMap((row) => row.b?.events ?? []).filter((e) => /^seeking/.test(e))
    .length

test.describe('AniParty late join', () => {
  test.setTimeout(180_000)

  test('joining a running room converges without restarting it', async ({
    browser,
  }, info) => {
    const host = await newPerson(browser)
    const path = await openRoom(host)
    await expect
      .poll(async () => (await read(host))?.at ?? 0, { timeout: 40_000 })
      .toBeGreaterThan(20)

    const guest = await newPerson(browser, SLOW_MS)
    const sampling = sample(host, guest, 40_000)
    await goIn(guest, path)
    const rows = await sampling
    await attach(info, 'late-join timeline', rows)
    console.log(`B seeks: ${seeks(rows)}`)

    // Nothing restarts the room.
    const first = rows.find((row) => row.a)?.a
    let peak = 0
    for (const { a } of rows) {
      if (!a) continue
      peak = Math.max(peak, a.at)
      if (peak >= 5)
        expect(a.at, `A at ${a.at} after ${peak}`).toBeGreaterThan(5)
      expect(a.item).toBe(first?.item)
      expect(a.url).toBe(path)
    }

    // B converges within 20 s of playing, and stays.
    const playing = rows.findIndex((row) => row.b && row.b.at > 0.5)
    expect(playing, 'B never played').toBeGreaterThanOrEqual(0)
    const from = rows[playing].s
    const gaps = rows
      .filter((row) => row.s >= from && row.a && row.b)
      .map((row) => ({
        s: row.s,
        gap: Math.abs((row.a?.at ?? 0) - (row.b?.at ?? 0)),
      }))
    const settled = gaps.find((row) => row.gap <= 1)
    expect(settled, 'B never got within 1 s of A').toBeDefined()
    expect(settled?.s ?? 99, 'B took too long').toBeLessThanOrEqual(from + 20)
    for (const row of gaps.filter((g) => g.s >= (settled?.s ?? 0)))
      expect(row.gap, `gap at ${row.s}s`).toBeLessThanOrEqual(1)
  })

  test('opening the same episode while in the room does not restart it', async ({
    browser,
  }, info) => {
    const host = await newPerson(browser)
    const path = await openRoom(host)
    await expect
      .poll(async () => (await read(host))?.at ?? 0, { timeout: 40_000 })
      .toBeGreaterThan(15)

    const guest = await newPerson(browser)
    await goIn(guest, path)
    await expect
      .poll(async () => (await read(guest))?.at ?? 0)
      .toBeGreaterThan(5)
    // Away from the room's page, the tab still remembers the room.
    await guest.goto('/party')
    const sampling = sample(host, guest, 15_000)
    await guest.goto(EPISODE)
    const rows = await sampling
    await attach(info, 'same-episode timeline', rows)

    let peak = 0
    for (const { a } of rows) {
      if (!a) continue
      peak = Math.max(peak, a.at)
      expect(a.at, `host at ${a.at} after ${peak}`).toBeGreaterThan(5)
    }
  })
})
