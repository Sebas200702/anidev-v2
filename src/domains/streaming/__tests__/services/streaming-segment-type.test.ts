/**
 * Service-level tests for segment content-type correction.
 *
 * @module domains/streaming/__tests__/services/streaming-segment-type
 * @remarks Playlist and VTT content types are pinned in `streaming.test.ts`
 * ("rewrites an m3u8 manifest..." and "normalizes disguised subtitle...").
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const getEpisodeSourceById = vi.fn()
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: {
    getEpisodeSourceById,
    getEpisodeSourcesByEpisodeId: vi.fn().mockResolvedValue([]),
    getEpisodeSubtitlesByEpisodeId: vi.fn().mockResolvedValue([]),
  },
}))
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: {
    getByEpisodeId: vi.fn().mockResolvedValue(undefined),
  },
}))
vi.mock('@streaming/cache/source-health', () => ({
  getFailureCounts: vi.fn().mockResolvedValue(new Map()),
  markSourceFailed: vi.fn(),
}))

const fetchUpstreamStream = vi.fn()
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))
vi.mock('@streaming/services/variant-probe', () => ({
  normalizePlaylistQuality: vi.fn(),
  createHeadFetch: vi.fn(() => vi.fn()),
}))

const { streamingService } = await import('@streaming/services/streaming')
const { signStreamSource } = await import('@streaming/signing')
const { seal } = await import('@streaming/crypto')

const MASTER_URL = 'https://echomeadow.glowmoon.top/m/master.m3u8'

const segmentPath = () => {
  const expiry = String(Math.floor(Date.now() / 1000) + 3600)
  const hmac = signStreamSource('9.sun.sub', expiry)
  return `9.sun.sub/${expiry}/${hmac}/seg/${seal('https://echomeadow.glowmoon.top/m/seg-1.ts')}`
}

const serve = async (
  bytes: Uint8Array<ArrayBuffer> | ReadableStream<Uint8Array>,
  contentType: string,
  init: { status?: number; contentRange?: string; method?: string } = {}
) => {
  fetchUpstreamStream.mockResolvedValue(
    new Response(bytes, {
      status: init.status ?? 200,
      headers: {
        'Content-Type': contentType,
        ...(init.contentRange ? { 'Content-Range': init.contentRange } : {}),
      },
    })
  )
  const path = segmentPath()
  return streamingService.handleStreamRequest(
    new Request(`http://localhost:4321/api/stream/${path}`, {
      method: init.method ?? 'GET',
    }),
    path
  )
}

const tsBytes = (): Uint8Array<ArrayBuffer> => {
  const bytes = new Uint8Array(564)
  bytes.fill(0x11)
  bytes[0] = 0x47
  bytes[188] = 0x47
  bytes[376] = 0x47
  return bytes
}

beforeEach(() => {
  fetchUpstreamStream.mockReset()
  getEpisodeSourceById.mockResolvedValue({
    id: '9.sun.sub',
    src: seal(MASTER_URL),
    headers: null,
  })
})

describe('streamingService.handleStreamRequest — segment content type', () => {
  it('sends video/mp2t for TS bytes disguised as image/jpeg, body intact', async () => {
    const bytes = tsBytes()
    const response = await serve(bytes, 'image/jpeg')
    expect(response.headers.get('content-type')).toBe('video/mp2t')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes)
  })

  it('sends video/mp2t for TS bytes disguised as text/vnd.trolltech.linguist', async () => {
    const response = await serve(tsBytes(), 'text/vnd.trolltech.linguist')
    expect(response.headers.get('content-type')).toBe('video/mp2t')
  })

  it('keeps a genuine video/mp4 upstream type', async () => {
    const response = await serve(tsBytes(), 'video/mp4')
    expect(response.headers.get('content-type')).toBe('video/mp4')
  })

  it('keeps image/jpeg when the bytes are not media', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])
    const response = await serve(bytes, 'image/jpeg')
    expect(response.headers.get('content-type')).toBe('image/jpeg')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes)
  })

  it('keeps image/jpeg for a 206 that starts mid-segment', async () => {
    const response = await serve(tsBytes(), 'image/jpeg', {
      status: 206,
      contentRange: 'bytes 1000-1999/5000',
    })
    expect(response.status).toBe(206)
    expect(response.headers.get('content-type')).toBe('image/jpeg')
  })

  it('still sniffs a 206 that starts at byte 0', async () => {
    const response = await serve(tsBytes(), 'image/jpeg', {
      status: 206,
      contentRange: 'bytes 0-563/5000',
    })
    expect(response.headers.get('content-type')).toBe('video/mp2t')
  })

  it('keeps application/octet-stream for a 16-byte AES key starting 0x47', async () => {
    const key = new Uint8Array(16)
    key[0] = 0x47
    const response = await serve(key, 'application/octet-stream')
    expect(response.headers.get('content-type')).toBe(
      'application/octet-stream'
    )
  })

  // The route only exports GET: Astro answers HEAD through it, so HEAD is
  // exercised here at the service level (the route test mocks the service).
  it('answers HEAD with the sniffed type and cancels the unread body', async () => {
    const cancel = vi.fn()
    let isSent = false
    const upstream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (isSent) return
        isSent = true
        controller.enqueue(tsBytes())
      },
      cancel,
    })
    const response = await serve(upstream, 'image/jpeg', { method: 'HEAD' })
    expect(response.headers.get('content-type')).toBe('video/mp2t')
    await response.body?.cancel()
    expect(cancel).toHaveBeenCalled()
  })
})
