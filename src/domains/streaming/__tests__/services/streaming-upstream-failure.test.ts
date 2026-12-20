/**
 * Unit tests for source-health learning from stream sub-request failures.
 *
 * @module domains/streaming/__tests__/services/streaming-upstream-failure
 * @remarks
 * A segment/key sub-request that fails upstream counts as a failure of its
 * source, throttled per source. Client errors, aborts and our own validation
 * never count, and recording never alters the response.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))

const {
  getEpisodeSourceById,
  fetchUpstreamStream,
  markSourceFailed,
  claimFailureRecordSlot,
} = vi.hoisted(() => ({
  getEpisodeSourceById: vi.fn(),
  fetchUpstreamStream: vi.fn(),
  markSourceFailed: vi.fn(),
  claimFailureRecordSlot: vi.fn(),
}))
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: { getByEpisodeId: vi.fn() },
}))
vi.mock('@streaming/services/source-refresh', () => ({
  sourceRefresher: {
    refresh: vi.fn(),
    resolveAll: vi.fn().mockResolvedValue(false),
    waitForPending: vi.fn().mockResolvedValue(false),
    wasRefreshedRecently: vi.fn().mockReturnValue(false),
  },
}))
vi.mock('@streaming/cache/source-health', () => ({
  markSourceFailed,
  claimFailureRecordSlot,
  getFailureCounts: vi.fn(),
}))

const { streamingService } = await import('@streaming/services/streaming')
const { rankWithAlternatives } = await import(
  '@streaming/services/streaming/util'
)
const { signStreamSource } = await import('@streaming/signing')
const { seal } = await import('@streaming/crypto')

const MASTER_URL = 'https://bluelakepine.bayecho.top/m/master.m3u8'
const SEGMENT_URL = 'https://bluelakepine.bayecho.top/s/seg-1.ts'

const row = {
  id: '9.sun.sub',
  src: seal(MASTER_URL),
  provider: 'sun',
  headers: null,
  episodeId: 9,
  malId: 5114,
  episodeNumber: 7,
}

const subPath = (hmacOverride?: string, kind = 'seg') => {
  const exp = String(Math.floor(Date.now() / 1000) + 3600)
  const hmac = hmacOverride ?? signStreamSource('9.sun.sub', exp)
  return `9.sun.sub/${exp}/${hmac}/${kind}/${seal(SEGMENT_URL)}`
}

const request = (path: string, init?: RequestInit) =>
  new Request(`http://localhost:4321/api/stream/${path}`, init)

const upstreamError = (details?: unknown, cause?: unknown) =>
  new InfraError(
    ErrorCodes.STREAM_UPSTREAM_ERROR,
    'Upstream stream fetch failed',
    details,
    cause
  )

const run = (path: string, init?: RequestInit) =>
  streamingService.handleStreamRequest(request(path, init), path)

beforeEach(() => {
  vi.clearAllMocks()
  getEpisodeSourceById.mockResolvedValue(row)
  markSourceFailed.mockResolvedValue(undefined)
  const claimed = new Set<string>()
  claimFailureRecordSlot.mockImplementation(async (id: string) => {
    if (claimed.has(id)) return false
    claimed.add(id)
    return true
  })
})

describe('stream proxy — sub-request failures feed source health', () => {
  it.each([
    ['5xx', { status: 503 }],
    ['403', { status: 403 }],
    ['404', { status: 404 }],
    ['410', { status: 410 }],
    ['network/timeout (no status)', { url: SEGMENT_URL }],
  ])('records a failure on %s', async (_label, details) => {
    fetchUpstreamStream.mockRejectedValue(upstreamError(details))
    const path = subPath()

    await expect(run(path)).rejects.toMatchObject({
      code: ErrorCodes.STREAM_UPSTREAM_ERROR,
    })

    expect(markSourceFailed).toHaveBeenCalledWith(9, '9.sun.sub')
  })

  it('does not record a failing subtitle (vtt) sub-request', async () => {
    fetchUpstreamStream.mockRejectedValue(upstreamError({ status: 404 }))

    await run(subPath(undefined, 'vtt')).catch(() => undefined)

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('records at most one failure per source per window', async () => {
    fetchUpstreamStream.mockRejectedValue(upstreamError({ status: 502 }))
    const path = subPath()

    for (let attempt = 0; attempt < 3; attempt++) {
      await run(path).catch(() => undefined)
    }

    expect(markSourceFailed).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['400', { status: 400 }],
    ['429', { status: 429 }],
    ['content validation', { reason: 'manifest-over-budget' }],
  ])('does not record a %s', async (_label, details) => {
    fetchUpstreamStream.mockRejectedValue(upstreamError(details))
    const path = subPath()

    await run(path).catch(() => undefined)

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('does not record a client abort', async () => {
    const controller = new AbortController()
    controller.abort()
    fetchUpstreamStream.mockRejectedValue(upstreamError({ status: 502 }))
    const path = subPath()

    await run(path, { signal: controller.signal }).catch(() => undefined)

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('does not record an abort-caused transport error', async () => {
    const abort = new DOMException('aborted', 'AbortError')
    fetchUpstreamStream.mockRejectedValue(upstreamError({ url: 'x' }, abort))
    const path = subPath()

    await run(path).catch(() => undefined)

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('does not record a client error (invalid signature)', async () => {
    const path = subPath('0'.repeat(64))

    await expect(run(path)).rejects.toMatchObject({
      code: ErrorCodes.SIGNATURE_INVALID,
    })

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('does not record a missing source (404)', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    const path = subPath()

    await expect(run(path)).rejects.toMatchObject({
      code: ErrorCodes.STREAM_SOURCE_NOT_FOUND,
    })

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('does not record a successful sub-request', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response(new Uint8Array([0x47]), {
        status: 200,
        headers: { 'Content-Type': 'video/mp2t' },
      })
    )

    await run(subPath())

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('keeps the upstream error when the store throws', async () => {
    fetchUpstreamStream.mockRejectedValue(upstreamError({ status: 502 }))
    markSourceFailed.mockRejectedValue(new Error('dragonfly down'))
    claimFailureRecordSlot.mockRejectedValue(new Error('dragonfly down'))

    await expect(run(subPath())).rejects.toMatchObject({
      code: ErrorCodes.STREAM_UPSTREAM_ERROR,
    })
  })

  it('does not record a failing master (manifest) request', async () => {
    fetchUpstreamStream.mockRejectedValue(upstreamError({ status: 502 }))
    const exp = String(Math.floor(Date.now() / 1000) + 3600)
    const path = `9.sun.sub/${exp}/${signStreamSource('9.sun.sub', exp)}`

    await run(path).catch(() => undefined)

    expect(markSourceFailed).not.toHaveBeenCalled()
  })

  it('ranks a failed source after healthy ones', () => {
    const base = {
      quality: '1080p',
      audioLanguage: 'ja',
      subtitleType: 'soft',
      hardsubLanguage: null,
    }
    const sources = [
      { ...base, id: 'a', priority: 1 },
      { ...base, id: 'b', priority: 2 },
    ]
    const ranked = rankWithAlternatives(sources, new Map([['a', 1]]))
    expect(ranked.map((s) => s.id)).toEqual(['b', 'a'])
  })
})
