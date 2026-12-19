/**
 * Unit tests for the variant probe and quality normalization service.
 *
 * @module domains/streaming/__tests__/services/variant-probe
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const { loggerWarn } = vi.hoisted(() => ({ loggerWarn: vi.fn() }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: loggerWarn } }))

const { getProbeResult, setProbeResult } = vi.hoisted(() => ({
  getProbeResult: vi.fn(),
  setProbeResult: vi.fn(),
}))
vi.mock('@streaming/cache/variant-probe', () => ({
  getProbeResult,
  setProbeResult,
}))

const { probeSiblings, normalizePlaylistQuality } = await import(
  '@streaming/services/variant-probe'
)
const { buildSiblingCandidates } = await import('@streaming/playlist/quality')

const MEDIA_URL = 'https://cdn.example/hls/720/index.m3u8'
const MEDIA = '#EXTM3U\n#EXTINF:6.0,\nseg-1.ts\n#EXT-X-ENDLIST'
const mpegurl = (status = 200, type = 'application/vnd.apple.mpegurl') =>
  new Response(null, { status, headers: { 'content-type': type } })

/** Answers 200 mpegurl for URLs containing one of `alive`, else 404. */
const headFor = (alive: string[]) =>
  vi.fn(async (url: string) =>
    alive.some((token) => url.includes(token)) ? mpegurl() : mpegurl(404)
  )

/** Each test gets its own source id: the warm-up keeps per-source state. */
let nextSourceId = 100

const input = (overrides = {}) => ({
  sourceId: `${nextSourceId}.sun.sub`,
  text: MEDIA,
  baseUrl: MEDIA_URL,
  provider: 'direct',
  hasPeerSources: false,
  headFetch: headFor(['/1080/', '/480/']),
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  nextSourceId += 1
  getProbeResult.mockResolvedValue(undefined)
})

describe('probeSiblings', () => {
  it('keeps only 200 + mpegurl answers and probes at most 4 URLs', async () => {
    const candidates = buildSiblingCandidates(MEDIA_URL, 'direct')
    const head = vi.fn(async (url: string) => {
      if (url.includes('/1080/')) return mpegurl()
      if (url.includes('/480/')) return mpegurl(200, 'text/html')
      return mpegurl(404)
    })
    const { alive, complete } = await probeSiblings(candidates, head, MEDIA_URL)
    expect(alive.map(({ height }) => height)).toEqual([1080])
    expect(complete).toBe(true)
    expect(head.mock.calls.length).toBeLessThanOrEqual(4)
  })

  it.each([
    ['a thrown error', () => Promise.reject(new Error('timeout'))],
    ['a 503', () => Promise.resolve(mpegurl(503))],
    ['a 429', () => Promise.resolve(mpegurl(429))],
  ])('marks the outcome incomplete on %s', async (_name, answer) => {
    const candidates = buildSiblingCandidates(MEDIA_URL, 'direct')
    const head = vi.fn(answer)
    expect((await probeSiblings(candidates, head, MEDIA_URL)).complete).toBe(
      false
    )
  })

  it('refuses an unsafe source host before any HEAD', async () => {
    const url = 'http://127.0.0.1/hls/720/index.m3u8'
    const head = vi.fn()
    const outcome = await probeSiblings(
      buildSiblingCandidates(url, 'direct'),
      head,
      url
    )
    expect(head).not.toHaveBeenCalled()
    expect(outcome).toEqual({ alive: [], complete: false })
  })

  it('never probes a candidate on another host', async () => {
    const head = headFor(['/'])
    const outcome = await probeSiblings(
      [
        { height: 1080, url: 'https://evil.example/hls/1080/index.m3u8' },
        { height: 480, url: 'https://cdn.example/hls/480/index.m3u8' },
      ],
      head,
      MEDIA_URL
    )
    expect(head).toHaveBeenCalledTimes(1)
    expect(outcome.alive.map(({ height }) => height)).toEqual([480])
  })
})

describe('normalizePlaylistQuality, case C', () => {
  it('cache miss: serves the original now and warms the cache in the background', async () => {
    const headFetch = headFor(['/1080/', '/480/'])
    const result = await normalizePlaylistQuality(input({ headFetch }))
    expect(result).toBe(MEDIA)
    await vi.waitFor(() =>
      expect(setProbeResult).toHaveBeenCalledWith(
        `${nextSourceId}.sun.sub`,
        MEDIA_URL,
        [1080, 480]
      )
    )
  })

  it('cache hit: synthesizes a master without touching the network', async () => {
    getProbeResult.mockResolvedValue([1080, 480])
    const headFetch = vi.fn()
    const result = await normalizePlaylistQuality(input({ headFetch }))
    const lines = result.split('\n')
    expect(lines[0]).toBe('#EXTM3U')
    expect(result).toMatch(
      /RESOLUTION=1920x1080\nhttps:\/\/cdn.example\/hls\/1080\//
    )
    expect(result).toContain(`RESOLUTION=1280x720\n${MEDIA_URL}`)
    expect(result).toContain('RESOLUTION=854x480')
    expect(result).not.toContain('/360/')
    expect(headFetch).not.toHaveBeenCalled()
  })

  it('rebuilds siblings from the live URL, query token included', async () => {
    getProbeResult.mockResolvedValue([1080])
    const result = await normalizePlaylistQuality(
      input({ baseUrl: `${MEDIA_URL}?token=fresh` })
    )
    expect(result).toContain(
      'https://cdn.example/hls/1080/index.m3u8?token=fresh'
    )
    expect(result).not.toContain('token=stale')
  })

  it('scales sibling bandwidth from the declared one, monotonic', async () => {
    getProbeResult.mockResolvedValue([1080, 480, 360])
    const master = [
      '#EXTM3U',
      '#EXT-X-STREAM-INF:BANDWIDTH=4000000,AVERAGE-BANDWIDTH=3800000,CODECS="avc1.64,mp4a.40",FRAME-RATE=24',
      '720/index.m3u8',
    ].join('\n')
    const result = await normalizePlaylistQuality(
      input({ text: master, baseUrl: 'https://cdn.example/hls/master.m3u8' })
    )
    const bandwidths = [...result.matchAll(/BANDWIDTH=(\d+),RESOLUTION/g)].map(
      (found) => Number(found[1])
    )
    expect(bandwidths).toEqual([6_000_000, 4_000_000, 2_666_667, 2_000_000])
    expect(bandwidths).toEqual([...bandwidths].sort((a, b) => b - a))
  })

  it('strips AVERAGE-BANDWIDTH and CODECS from siblings, not from the original', async () => {
    getProbeResult.mockResolvedValue([1080])
    const master = [
      '#EXTM3U',
      '#EXT-X-STREAM-INF:BANDWIDTH=4000000,AVERAGE-BANDWIDTH=3800000,CODECS="avc1.64,mp4a.40",FRAME-RATE=24',
      '720/index.m3u8',
    ].join('\n')
    const result = await normalizePlaylistQuality(
      input({ text: master, baseUrl: 'https://cdn.example/hls/master.m3u8' })
    )
    const [sibling, original] = result
      .split('\n')
      .filter((line) => line.startsWith('#EXT-X-STREAM-INF'))
    expect(sibling).toContain('FRAME-RATE=24')
    expect(sibling).not.toMatch(/AVERAGE-BANDWIDTH|CODECS/)
    expect(original).toContain('CODECS="avc1.64,mp4a.40"')
  })

  it('cached "no siblings" leaves the playlist untouched', async () => {
    getProbeResult.mockResolvedValue([])
    const headFetch = vi.fn()
    expect(await normalizePlaylistQuality(input({ headFetch }))).toBe(MEDIA)
    expect(headFetch).not.toHaveBeenCalled()
  })

  it('does not cache an incomplete probe', async () => {
    const headFetch = vi.fn().mockRejectedValue(new Error('timeout'))
    await normalizePlaylistQuality(input({ headFetch }))
    await vi.waitFor(() => expect(headFetch).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(setProbeResult).not.toHaveBeenCalled()
  })

  it('shares one probe between concurrent manifest requests', async () => {
    const headFetch = headFor(['/1080/'])
    const shared = input({ headFetch })
    await Promise.all([
      normalizePlaylistQuality(shared),
      normalizePlaylistQuality(shared),
      normalizePlaylistQuality(shared),
    ])
    await vi.waitFor(() => expect(setProbeResult).toHaveBeenCalledTimes(1))
    expect(headFetch).toHaveBeenCalledTimes(3)
  })

  it('does not probe an unsafe host', async () => {
    const headFetch = vi.fn()
    const url = 'http://127.0.0.1/hls/720/index.m3u8'
    await normalizePlaylistQuality(input({ baseUrl: url, headFetch }))
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(headFetch).not.toHaveBeenCalled()
    expect(setProbeResult).not.toHaveBeenCalled()
  })

  it('single-variant master keeps its media groups', async () => {
    getProbeResult.mockResolvedValue([1080])
    const master = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="en",URI="en.vtt"',
      '#EXT-X-STREAM-INF:BANDWIDTH=2500000,SUBTITLES="subs"',
      '720/index.m3u8',
    ].join('\r\n')
    const result = await normalizePlaylistQuality(
      input({ text: master, baseUrl: 'https://cdn.example/hls/master.m3u8' })
    )
    expect(result).toContain('#EXT-X-MEDIA:TYPE=SUBTITLES')
    expect(result).toContain(
      'BANDWIDTH=2500000,RESOLUTION=1280x720,SUBTITLES="subs"'
    )
    expect(result).toContain('RESOLUTION=1920x1080,SUBTITLES="subs"')
    expect(result).not.toContain('\r')
  })

  it('fails open when the cache read throws', async () => {
    getProbeResult.mockRejectedValue(new Error('boom'))
    expect(await normalizePlaylistQuality(input())).toBe(MEDIA)
    expect(loggerWarn).toHaveBeenCalledWith(
      expect.objectContaining({ err: expect.any(Error) }),
      'Quality normalization degraded (fail-open)'
    )
  })
})

describe('normalizePlaylistQuality, other cases', () => {
  it('B fills RESOLUTION; A and E pass through untouched', async () => {
    const noRes =
      '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=5500000\n1080/i.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2500000\n720/i.m3u8'
    const withRes =
      '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1,RESOLUTION=1280x720\na.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2,RESOLUTION=640x360\nb.m3u8'
    expect(await normalizePlaylistQuality(input({ text: noRes }))).toContain(
      'RESOLUTION=1920x1080'
    )
    expect(await normalizePlaylistQuality(input({ text: withRes }))).toBe(
      withRes
    )
    const single = input({ baseUrl: 'https://cdn.example/a.m3u8' })
    expect(await normalizePlaylistQuality(single)).toBe(MEDIA)
    expect(single.headFetch).not.toHaveBeenCalled()
  })
})
