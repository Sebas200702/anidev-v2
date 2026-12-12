/**
 * Unit tests for the variant probe and quality normalization service.
 *
 * @module domains/streaming/__tests__/services/variant-probe
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const { getProbeResult, setProbeResult } = vi.hoisted(() => ({
  getProbeResult: vi.fn(),
  setProbeResult: vi.fn(),
}))
vi.mock('../../cache/variant-probe', () => ({ getProbeResult, setProbeResult }))

const { probeSiblings, normalizePlaylistQuality } = await import(
  '../../services/variant-probe'
)
const { buildSiblingCandidates } = await import('../../playlist/quality')

const MEDIA_URL = 'https://cdn.example/hls/720/index.m3u8'
const MEDIA = '#EXTM3U\n#EXTINF:6.0,\nseg-1.ts\n#EXT-X-ENDLIST'
const mpegurl = (status = 200, type = 'application/vnd.apple.mpegurl') =>
  new Response(null, { status, headers: { 'content-type': type } })

/** Answers 200 mpegurl for URLs containing one of `alive`, else 404. */
const headFor = (alive: string[]) =>
  vi.fn(async (url: string) =>
    alive.some((token) => url.includes(token)) ? mpegurl() : mpegurl(404)
  )

const input = (overrides = {}) => ({
  sourceId: 7,
  text: MEDIA,
  baseUrl: MEDIA_URL,
  provider: 'direct',
  hasPeerSources: false,
  headFetch: headFor(['/1080/', '/480/']),
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  getProbeResult.mockResolvedValue(undefined)
})

describe('probeSiblings', () => {
  it('keeps only 200 + mpegurl answers and probes at most 4 URLs', async () => {
    const candidates = buildSiblingCandidates(MEDIA_URL, 'direct')
    const head = vi.fn(async (url: string) => {
      if (url.includes('/1080/')) return mpegurl()
      if (url.includes('/480/')) return mpegurl(200, 'text/html')
      if (url.includes('/360/')) throw new Error('timeout')
      return mpegurl(404)
    })
    const alive = await probeSiblings(candidates, head)
    expect(alive.map(({ height }) => height)).toEqual([1080])
    expect(head.mock.calls.length).toBeLessThanOrEqual(4)
  })
})

describe('normalizePlaylistQuality', () => {
  it('case C: synthesizes a master with the original and live siblings', async () => {
    const result = await normalizePlaylistQuality(input())
    const lines = result.split('\n')
    expect(lines[0]).toBe('#EXTM3U')
    expect(result).toMatch(
      /RESOLUTION=1920x1080\nhttps:\/\/cdn.example\/hls\/1080\//
    )
    expect(result).toContain(`RESOLUTION=1280x720\n${MEDIA_URL}`)
    expect(result).toContain('RESOLUTION=854x480')
    expect(result).not.toContain('/360/')
    expect(setProbeResult).toHaveBeenCalledWith(7, MEDIA_URL, expect.any(Array))
  })

  it('case C: reuses the cached probe without touching the network', async () => {
    getProbeResult.mockResolvedValue([
      { height: 480, url: 'https://cdn.example/hls/480/index.m3u8' },
    ])
    const headFetch = vi.fn()
    const result = await normalizePlaylistQuality(input({ headFetch }))
    expect(headFetch).not.toHaveBeenCalled()
    expect(result).toContain('RESOLUTION=854x480')
  })

  it('case C: no live sibling leaves the playlist untouched and caches it', async () => {
    const result = await normalizePlaylistQuality(
      input({ headFetch: headFor([]) })
    )
    expect(result).toBe(MEDIA)
    expect(setProbeResult).toHaveBeenCalledWith(7, MEDIA_URL, [])
  })

  it('case C: single-variant master keeps its media groups', async () => {
    const master = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="en",URI="en.vtt"',
      '#EXT-X-STREAM-INF:BANDWIDTH=2500000,SUBTITLES="subs"',
      '720/index.m3u8',
    ].join('\n')
    const result = await normalizePlaylistQuality(
      input({ text: master, baseUrl: 'https://cdn.example/hls/master.m3u8' })
    )
    expect(result).toContain('#EXT-X-MEDIA:TYPE=SUBTITLES')
    expect(result).toContain(
      'BANDWIDTH=2500000,RESOLUTION=1280x720,SUBTITLES="subs"'
    )
    expect(result).toContain('RESOLUTION=1920x1080,SUBTITLES="subs"')
    expect(result).toContain('https://cdn.example/hls/720/index.m3u8')
  })

  it('fails open: a throwing fetch returns the original playlist', async () => {
    const headFetch = vi.fn().mockRejectedValue(new Error('boom'))
    expect(await normalizePlaylistQuality(input({ headFetch }))).toBe(MEDIA)
  })

  it('case B: fills RESOLUTION; A and E pass through untouched', async () => {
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
