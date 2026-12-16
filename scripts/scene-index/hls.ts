/**
 * Parallel HLS segment download with ordered reassembly.
 *
 * @module scripts/scene-index/hls
 *
 * @remarks
 * ffmpeg fetches segments one after another, which makes a proxied stream
 * latency-bound. Here up to {@link SEGMENT_CONCURRENCY} segments of an episode
 * are in flight and their bytes are yielded in playlist order (to be piped to
 * ffmpeg's stdin). The app proxy allows 600 segment requests/min per IP, so
 * every fetch of the process shares one pacing gate and a 429 is retried.
 * Encrypted playlists are not handled (callers fall back to ffmpeg + URL).
 */
import { DIRECT, SEGMENT_CONCURRENCY, SHARD } from './config'
import { directBytes } from './direct-fetch'
import { type Playlist, parsePlaylist } from './playlist'

/** Minimum gap between segment requests process-wide (600/min limit), scaled by the shard count so all shards together stay under the cap. */
const SEGMENT_GAP_MS = Number(process.env.SEGMENT_GAP_MS ?? 105) * SHARD.n

/** Process-wide data budget; every byte fetched here counts against it. */
export const budget = { limitBytes: Number.POSITIVE_INFINITY, usedBytes: 0 }

export class BudgetError extends Error {
  constructor() {
    super('data budget reached')
  }
}

/** Bytes fetched so far; shared by the caller for the network report. */
export interface ByteCounter {
  bytes: number
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let nextSlot = 0
const gate = async (): Promise<void> => {
  const at = Math.max(Date.now(), nextSlot)
  nextSlot = at + SEGMENT_GAP_MS
  await sleep(at - Date.now())
}

/** GET with pacing and retries (429, 5xx, transport errors). */
export const fetchBytes = async (
  url: string,
  counter?: ByteCounter
): Promise<Uint8Array> => {
  for (let attempt = 0; ; attempt++) {
    if (budget.usedBytes >= budget.limitBytes) throw new BudgetError()
    if (DIRECT && attempt === 0) {
      const direct = await directBytes(url).catch((e) => {
        if (process.env.DIRECT_DEBUG) console.error('[direct] err', e.message)
        return null
      })
      if (direct) {
        budget.usedBytes += direct.length
        if (counter) counter.bytes += direct.length
        return direct
      }
      if (process.env.DIRECT_DEBUG)
        console.error('[direct] null', url.slice(-40))
    }
    await gate()
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
      if (res.ok) {
        const buf = new Uint8Array(await res.arrayBuffer())
        budget.usedBytes += buf.length
        if (counter) counter.bytes += buf.length
        return buf
      }
      if (attempt >= 8 || (res.status < 500 && res.status !== 429))
        throw new Error(`${res.status} ${url.slice(0, 80)}`)
      await sleep(
        res.status === 429 ? 5000 + attempt * 3000 : 1000 * (attempt + 1)
      )
    } catch (e) {
      if (e instanceof BudgetError || attempt >= 8) throw e
      await sleep(1000 * (attempt + 1))
    }
  }
}

export const loadPlaylist = async (url: string): Promise<Playlist> => {
  const text = new TextDecoder().decode(await fetchBytes(url))
  return parsePlaylist(text, url)
}

/** Yields init then segments in order, fetched in parallel, minus `skip` already held. */
export async function* hlsBytes(
  pl: Playlist,
  counter: ByteCounter,
  skip = 0
): AsyncGenerator<Uint8Array> {
  const urls = [
    ...(pl.init ? [pl.init] : []),
    ...pl.segments.map((s) => s.url),
  ].slice(skip)
  const window: Promise<Uint8Array>[] = []
  let next = 0
  const fill = () => {
    while (window.length < SEGMENT_CONCURRENCY && next < urls.length) {
      const p = fetchBytes(urls[next++], counter)
      p.catch(() => undefined) // surfaced when awaited in order
      window.push(p)
    }
  }
  fill()
  while (window.length) {
    const head = window.shift() as Promise<Uint8Array>
    const bytes = await head
    fill()
    yield bytes
  }
}
