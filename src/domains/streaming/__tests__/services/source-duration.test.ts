/**
 * @module domains/streaming/__tests__/services/source-duration.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const mocks = vi.hoisted(() => ({
  rows: vi.fn(),
  row: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
  fetch: vi.fn(),
}))
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: {
    getEpisodeSourcesByEpisodeId: mocks.rows,
    getEpisodeSourceById: mocks.row,
  },
}))
vi.mock('@streaming/cache/source-duration', () => ({
  getSourceDurations: mocks.get,
  setSourceDuration: mocks.set,
}))
vi.mock('@streaming/hosts', () => ({
  assertUpstreamHostAllowed: () => ({}),
  mergeRowHeaders: () => ({}),
}))
vi.mock('@streaming/providers', () => ({
  resolveProviderStrategy: () => ({ resolveSourceUrl: (src: string) => src }),
}))
vi.mock('@streaming/services/upstream-fetch', () => ({
  fetchUpstreamStream: mocks.fetch,
}))
vi.mock('@streaming/services/streaming', () => ({
  readBoundedText: (response: Response) => response.text(),
}))

import { sourceDurationService } from '@streaming/services/source-duration'
import { mp4Seconds } from '@streaming/services/source-duration/mp4'

const media = '#EXTM3U\n#EXTINF:6.5,\na.ts\n#EXTINF:4,\nb.ts\n#EXT-X-ENDLIST'
const master =
  '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1,RESOLUTION=1x1080\nhigh/v.m3u8\n'

const box = (type: string, size: number, body: number[] = []) => {
  const bytes = new Uint8Array(Math.max(8 + body.length, 8))
  new DataView(bytes.buffer).setUint32(0, size)
  bytes.set(
    [...type].map((c) => c.charCodeAt(0)),
    4
  )
  bytes.set(body, 8)
  return bytes
}
const u32 = (n: number) => [
  n >>> 24,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
]
/** `ftyp`, a big `mdat` and `moov` at the very end. */
const mp4 = (scale: number, length: number) => {
  const file = new Uint8Array(24 + 5000 + 200)
  file.set(box('ftyp', 24), 0)
  file.set(box('mdat', 5000), 24)
  const mvhd = box('mvhd', 108, [
    ...u32(0),
    ...u32(0),
    ...u32(0),
    ...u32(scale),
    ...u32(length),
  ])
  file.set(box('moov', 200, [...mvhd]), 5024)
  return file
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset()
  mocks.get.mockResolvedValue(new Map())
  mocks.row.mockImplementation(async (id: string) => ({
    id,
    src: `https://cdn.example/${id}/index.m3u8`,
    provider: id,
    headers: null,
  }))
})

describe('mp4Seconds', () => {
  it('finds the header after the video by jumping over it', async () => {
    const file = mp4(1000, 1_400_060)
    const asked: number[] = []
    const seconds = await mp4Seconds(async (offset) => {
      asked.push(offset)
      return file.slice(offset, offset + 256)
    })
    expect(seconds).toBe(1400.06)
    expect(asked).toEqual([0, 24, 5024])
  })

  it('gives up on something that is not an mp4', async () => {
    expect(await mp4Seconds(async () => new Uint8Array(256))).toBeUndefined()
    expect(await mp4Seconds(async () => undefined)).toBeUndefined()
  })
})

describe('sourceDurationService', () => {
  it('adds up the first quality of a master playlist', async () => {
    mocks.rows.mockResolvedValue([{ id: 'a', format: 'hls' }])
    mocks.fetch.mockImplementation(
      async ({ url }: { url: string }) =>
        new Response(url.endsWith('high/v.m3u8') ? media : master)
    )
    expect(await sourceDurationService.ofEpisode(1)).toEqual({ a: 10.5 })
    expect(mocks.set).toHaveBeenCalledWith('a', 10.5)
  })

  it('asks an mp4 only for bits of it', async () => {
    const file = mp4(10, 14_000)
    mocks.rows.mockResolvedValue([{ id: 'a', format: 'mp4' }])
    mocks.fetch.mockImplementation(async ({ range }: { range: string }) => {
      const [from, to] = range.replace('bytes=', '').split('-').map(Number)
      return new Response(file.slice(from, to + 1), { status: 206 })
    })
    expect(await sourceDurationService.ofEpisode(1)).toEqual({ a: 1400 })
  })

  it('does not ask again for what is known, not even for the unknown', async () => {
    mocks.rows.mockResolvedValue([
      { id: 'a', format: 'hls' },
      { id: 'b', format: 'hls' },
    ])
    mocks.get.mockResolvedValue(
      new Map<string, number | null>([
        ['a', 1400],
        ['b', null],
      ])
    )
    expect(await sourceDurationService.ofEpisode(1)).toEqual({ a: 1400 })
    expect(mocks.fetch).not.toHaveBeenCalled()
  })

  it('leaves out a source that fails and remembers that it did', async () => {
    mocks.rows.mockResolvedValue([
      { id: 'a', format: 'hls' },
      { id: 'b', format: 'hls' },
    ])
    mocks.fetch.mockImplementation(async ({ url }: { url: string }) => {
      if (url.includes('/b/')) throw new Error('down')
      return new Response(media)
    })
    expect(await sourceDurationService.ofEpisode(1)).toEqual({ a: 10.5 })
    expect(mocks.set).toHaveBeenCalledWith('b', undefined)
  })
})
