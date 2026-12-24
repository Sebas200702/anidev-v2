/**
 * A music file is downloaded once, read while it fills and kept for the next
 * time.
 *
 * @module domains/media/__tests__/services/music-store
 */
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  MEDIA_CACHE_DIR: '',
  APP_BASE_URL: 'http://localhost',
}))
const fetchMediaStream = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@media/services/media-fetch', () => ({ fetchMediaStream }))

vi.mock('@media/services/music-store/limits', async (original) => ({
  ...(await original<object>()),
  PACE_MS: 20,
  FAILURE_BACKOFF_MS: 20,
}))

const TOTAL = 7 * 1024 * 1024 + 123
const video = new Uint8Array(TOTAL).map((_, index) => (index * 31) % 251)
const URL_A = 'https://v.test/a.webm'

/** Requests alive at the same time, and the most there were. */
let alive = 0
let most = 0
let starts: number[] = []
/** Ends of files asked for apart from the rest. */
let tails = 0

const upstream =
  (delayMs = 1) =>
  async (_url: string, options: { range: string; signal?: AbortSignal }) => {
    const [, from, to] = /bytes=(\d+)-(\d+)/.exec(options.range) ?? []
    const suffix = /bytes=-(\d+)/.exec(options.range)?.[1]
    const start = suffix ? TOTAL - Number(suffix) : Number(from)
    const end = suffix ? TOTAL : Math.min(Number(to) + 1, TOTAL)
    if (suffix) tails++
    else starts.push(start)
    most = Math.max(most, ++alive)
    let at = start
    let isOver = false
    const over = () => {
      if (!isOver) alive--
      isOver = true
    }
    return {
      status: 206,
      mimeType: 'video/webm',
      contentRange: `bytes ${start}-${end - 1}/${TOTAL}`,
      contentLength: String(end - start),
      stream: new ReadableStream<Uint8Array>({
        async pull(controller) {
          await new Promise((resolve) => setTimeout(resolve, delayMs))
          if (options.signal?.aborted) {
            over()
            return controller.error(options.signal.reason)
          }
          const stop = Math.min(at + 100_000, end)
          controller.enqueue(video.slice(at, stop))
          at = stop
          if (at < end) return
          over()
          controller.close()
        },
        cancel: over,
      }),
    }
  }

const bytesOf = async (stream: ReadableStream<Uint8Array>) =>
  new Uint8Array(await new Response(stream).arrayBuffer())

const load = async () => {
  vi.resetModules()
  const { openMusicRange } = await import('@media/services/music-store')
  return (url: string, range?: string) => openMusicRange(url, range)
}
const stored = () => readdir(join(env.MEDIA_CACHE_DIR, 'music'))
const isKept = async () =>
  (await stored()).some((name) => /^[0-9a-f]{64}$/.test(name))

beforeEach(async () => {
  env.MEDIA_CACHE_DIR = await mkdtemp(join(tmpdir(), 'music-store-'))
  alive = most = 0
  starts = []
  tails = 0
  fetchMediaStream.mockReset().mockImplementation(upstream())
})
afterEach(async () => {
  // Windows refuses while the store still holds a file.
  await rm(env.MEDIA_CACHE_DIR, { recursive: true, force: true }).catch(
    () => {}
  )
})

describe('openMusicRange', () => {
  it('answers the exact bytes while it downloads, asking once', async () => {
    const open = await load()
    const answer = await open(URL_A, 'bytes=0-')
    expect(answer?.status).toBe(206)
    expect(answer?.contentRange).toBe(`bytes 0-${TOTAL - 1}/${TOTAL}`)
    const bytes = await bytesOf(answer?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video)).toBe(0)
    expect(starts).toEqual([0])
  })

  it('keeps the video: the next server does not download it', async () => {
    const answer = await (await load())(URL_A, 'bytes=0-')
    await bytesOf(answer?.stream as ReadableStream<Uint8Array>)
    await vi.waitFor(async () => expect(await isKept()).toBe(true))
    fetchMediaStream.mockClear()

    const again = await (await load())(URL_A, 'bytes=1000-1999')
    expect(again?.contentRange).toBe(`bytes 1000-1999/${TOTAL}`)
    const bytes = await bytesOf(again?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video.slice(1000, 2000))).toBe(0)
    expect(fetchMediaStream).not.toHaveBeenCalled()
  })

  it('goes on to the end after the viewer closes the connection', async () => {
    const answer = await (await load())(URL_A, 'bytes=0-')
    const reader = answer?.stream.getReader()
    await reader?.read()
    await reader?.cancel()
    await vi.waitFor(async () => expect(await isKept()).toBe(true), 5000)
  })

  it('two viewers share one download', async () => {
    const open = await load()
    const [a, b] = await Promise.all([
      open(URL_A, 'bytes=0-'),
      open(URL_A, 'bytes=0-'),
    ])
    const [first, second] = await Promise.all(
      [a, b].map((it) => bytesOf(it?.stream as ReadableStream<Uint8Array>))
    )
    expect(Buffer.compare(first, second)).toBe(0)
    expect(new Set(starts).size).toBe(starts.length)
  })

  it('the end comes along with the beginning: reading it stops nothing', async () => {
    fetchMediaStream.mockImplementation(upstream(10))
    const open = await load()
    const head = await open(URL_A, 'bytes=0-')
    const reader = head?.stream.getReader()
    await reader?.read()
    await reader?.cancel()
    // What a browser does with a WebM: the index at the end, then back.
    const from = TOTAL - 12_000
    const index = await open(URL_A, `bytes=${from}-`)
    const bytes = await bytesOf(index?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video.slice(from))).toBe(0)
    const rest = await open(URL_A, 'bytes=65536-')
    const back = await bytesOf(rest?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(back, video.slice(65536))).toBe(0)
    expect(starts).toEqual([0])
    expect(tails).toBe(1)
  })

  it('a jump is downloaded before the rest', async () => {
    fetchMediaStream.mockImplementation(upstream(40))
    const open = await load()
    const head = await open(URL_A, 'bytes=0-')
    const reader = head?.stream.getReader()
    await reader?.read()
    const from = 6 * 1024 * 1024
    const jump = await open(URL_A, `bytes=${from}-${from + 99}`)
    const asked = starts.length
    const bytes = await bytesOf(jump?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video.slice(from, from + 100))).toBe(0)
    expect(starts.slice(asked)).toEqual([from])
    await reader?.cancel()
  })

  it('a failed download is tried again without the viewer noticing', async () => {
    let calls = 0
    const good = upstream()
    fetchMediaStream.mockImplementation((url, options) =>
      ++calls === 2 ? Promise.reject(new Error('503')) : good(url, options)
    )
    const answer = await (await load())(URL_A, 'bytes=0-')
    const bytes = await bytesOf(answer?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video)).toBe(0)
  }, 15_000)

  it('a file that was only got ready goes on while others are played', async () => {
    fetchMediaStream.mockImplementation(upstream(5))
    const open = await load()
    const ready = await open(URL_A, 'bytes=0-1')
    await bytesOf(ready?.stream as ReadableStream<Uint8Array>)
    const other = await open(`${URL_A}?other`, 'bytes=0-1')
    await bytesOf(other?.stream as ReadableStream<Uint8Array>)
    const all = await open(URL_A, 'bytes=0-')
    await bytesOf(all?.stream as ReadableStream<Uint8Array>)
    // One request for each file: nothing was stopped and asked for again.
    expect(starts).toEqual([0, 0])
  })

  it('what nobody hears any more waits for what is being heard', async () => {
    fetchMediaStream.mockImplementation(upstream(10))
    const urls = () => fetchMediaStream.mock.calls.map(([url]) => url)
    const open = await load()
    const left = (await open(URL_A, 'bytes=0-'))?.stream.getReader()
    await left?.read()
    await left?.cancel()
    const heard = await open(`${URL_A}?heard`, 'bytes=0-')
    const asked = urls().filter((url) => url === URL_A).length
    await bytesOf(heard?.stream as ReadableStream<Uint8Array>)
    expect(urls().filter((url) => url === URL_A).length).toBe(asked)
    // Then it goes on.
    await vi.waitFor(async () => {
      expect(urls().filter((url) => url === URL_A).length).toBe(asked + 1)
    })
  })

  it('a probe of a file that is here does not ask the host', async () => {
    const open = await load()
    const first = await open(URL_A, 'bytes=0-')
    await bytesOf(first?.stream as ReadableStream<Uint8Array>)
    const asked = starts.length
    const probe = await open(URL_A, 'bytes=0-0')
    expect(probe?.contentRange).toBe(`bytes 0-0/${TOTAL}`)
    await probe?.stream.cancel()
    expect(starts.length).toBe(asked)
  })

  it('without a range it answers the whole file', async () => {
    const open = await load()
    const whole = await open(URL_A, undefined)
    expect(whole?.status).toBe(200)
    expect(whole?.contentLength).toBe(String(TOTAL))
    const bytes = await bytesOf(whole?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video)).toBe(0)
    expect(starts).toEqual([0])
  })

  it('a host that refuses is asked again, then reported', async () => {
    const open = await load()
    const { UpstreamThrottledError } = await import('@media/errors')
    const refuse = () => Promise.reject(new UpstreamThrottledError('503', {}))
    const good = upstream()
    let calls = 0
    fetchMediaStream.mockImplementation((url, options) =>
      ++calls % 2 ? refuse() : good(url, options)
    )
    const answer = await open(URL_A, 'bytes=0-')
    const bytes = await bytesOf(answer?.stream as ReadableStream<Uint8Array>)
    expect(Buffer.compare(bytes, video)).toBe(0)
  })

  it('leaves to the caller what it cannot serve', async () => {
    const open = await load()
    expect(await open(URL_A, 'bytes=0-0')).toBeUndefined()
    expect(await open(URL_A, 'bytes=-500')).toBeUndefined()
    fetchMediaStream.mockRejectedValue(new Error('down'))
    expect(await open(URL_A, 'bytes=0-')).toBeUndefined()
  })
})
