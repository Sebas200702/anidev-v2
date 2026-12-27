/**
 * One page of an outlet: its host only, HTTPS only, robots.txt asked on every
 * hop, one request per host every 3 seconds, and limits of time and size. An
 * error never holds text of the page.
 *
 * @module domains/news/services/source-pages/request
 */
import { type Outlet, outletOf } from './outlets'
import { type PageFetch, pinnedFetch } from './pinned-fetch'
import { crawlDelayMs, NEWS_USER_AGENT, robotsAllows } from './robots'

const MAX_BYTES = 1.5 * 1024 * 1024
const MAX_ROBOTS_BYTES = 500_000
const TIMEOUT_MS = 15_000
const MAX_REDIRECTS = 3
const GAP_MS = 3000
/** An outlet that asks for longer waits is left alone. */
const MAX_GAP_MS = 30_000
const ROBOTS_TTL_MS = 60 * 60 * 1000

export interface RequestDeps {
  fetch?: PageFetch
  sleep?: (ms: number) => Promise<unknown>
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

const readCapped = async (response: Response, max: number) => {
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength
    if (size > max) throw new Error('Page too large')
    text += decoder.decode(chunk, { stream: true })
  }
  return text + decoder.decode()
}

const assertAllowed = (url: string, outlet: Outlet, rules: string | null) => {
  if (outletOf(url)?.host !== outlet.host) throw new Error('Off host')
  if (rules !== null && !robotsAllows(rules, url)) {
    throw new Error('Refused by robots.txt')
  }
}

/** Reads pages politely; one per process, so every caller waits its turn. */
export const createPageReader = ({
  fetch: send = pinnedFetch(),
  sleep = wait,
}: RequestDeps = {}) => {
  const turns = new Map<string, Promise<unknown>>()
  const robots = new Map<string, { body: string; until: number }>()

  /** Queues behind the last request to the host and the gap after it. */
  const inTurn = <T>(host: string, gap: number, job: () => Promise<T>) => {
    const last = turns.get(host) ?? Promise.resolve()
    const run = last.then(job)
    const next = run.then(
      () => sleep(gap),
      () => sleep(gap)
    )
    turns.set(host, next)
    return run
  }

  const get = async (
    url: string,
    outlet: Outlet,
    max: number,
    rules: string | null
  ) => {
    let target = url
    const gap = Math.max(GAP_MS, rules ? crawlDelayMs(rules) : 0)
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      assertAllowed(target, outlet, rules)
      const response = await inTurn(outlet.host, gap, () =>
        send(target, {
          headers: { 'User-Agent': NEWS_USER_AGENT, Accept: 'text/html' },
          redirect: 'manual',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      )
      const location = response.headers.get('location')
      if (response.status < 300 || response.status >= 400 || !location) {
        const text = response.ok ? await readCapped(response, max) : ''
        return { status: response.status, text }
      }
      target = new URL(location, target).toString()
    }
    throw new Error('Too many redirects')
  }

  const rulesOf = async (url: string, outlet: Outlet) => {
    const kept = robots.get(outlet.host)
    if (kept && kept.until > Date.now()) return kept.body
    const from = new URL('/robots.txt', url).toString()
    const { status, text } = await get(from, outlet, MAX_ROBOTS_BYTES, null)
    const isMissing = status === 404 || status === 410
    if (status !== 200 && !isMissing) throw new Error('No robots.txt')
    robots.set(outlet.host, { body: text, until: Date.now() + ROBOTS_TTL_MS })
    return text
  }

  /** @returns The HTML of the article @throws When it may not be read */
  return async (url: string, outlet: Outlet): Promise<string> => {
    const rules = await rulesOf(url, outlet)
    if (crawlDelayMs(rules) > MAX_GAP_MS) throw new Error('Crawl delay')
    const { status, text } = await get(url, outlet, MAX_BYTES, rules)
    if (status !== 200) throw new Error(`HTTP ${status}`)
    return text
  }
}
