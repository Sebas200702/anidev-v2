/**
 * Unit tests for the stream proxy's on-demand source refresh.
 *
 * @module domains/streaming/__tests__/services/streaming-refresh
 * @remarks
 * Manifest requests wait for an in-flight refresh of their episode before
 * reading the row, and a manifest the upstream refuses triggers one refresh
 * and one retry with the new link. Sub-requests (sealed blobs) never refresh.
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

const { getEpisodeSourceById, fetchUpstreamStream, refresher } = vi.hoisted(
  () => ({
    getEpisodeSourceById: vi.fn(),
    fetchUpstreamStream: vi.fn(),
    refresher: {
      refresh: vi.fn(),
      resolveAll: vi.fn(),
      waitForPending: vi.fn(),
      wasRefreshedRecently: vi.fn(),
    },
  })
)
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))
vi.mock('@streaming/services/source-refresh', () => ({
  sourceRefresher: refresher,
}))

const { streamingService } = await import('@streaming/services/streaming')
const { signStreamSource } = await import('@streaming/signing')
const { seal } = await import('@streaming/crypto')

const STALE_URL = 'https://bluelakepine.bayecho.top/m/stale-token.m3u8'
const FRESH_URL = 'https://bluelakepine.bayecho.top/m/fresh-token.m3u8'

const rowWith = (url: string) => ({
  id: '9.sun.sub',
  src: seal(url),
  provider: 'sun',
  headers: null,
  episodeId: 9,
  malId: 5114,
  episodeNumber: 7,
})

const manifestPath = () => {
  const expiry = String(Math.floor(Date.now() / 1000) + 3600)
  return `9.sun.sub/${expiry}/${signStreamSource('9.sun.sub', expiry)}`
}

const request = (path: string) =>
  new Request(`http://localhost:4321/api/stream/${path}`)

const playlist = () =>
  new Response('#EXTM3U\nseg-1.ts\n', {
    status: 200,
    headers: { 'Content-Type': 'application/vnd.apple.mpegurl' },
  })

const expired = () =>
  new InfraError(
    ErrorCodes.STREAM_UPSTREAM_ERROR,
    'Upstream stream fetch failed'
  )

const fetchedUrls = () =>
  fetchUpstreamStream.mock.calls.map(([target]) => target.url)

beforeEach(() => {
  vi.clearAllMocks()
  getEpisodeSourceById.mockResolvedValue(rowWith(STALE_URL))
  refresher.waitForPending.mockResolvedValue(false)
  refresher.wasRefreshedRecently.mockReturnValue(false)
  refresher.refresh.mockResolvedValue(true)
  refresher.resolveAll.mockResolvedValue(true)
  fetchUpstreamStream.mockResolvedValue(playlist())
})

describe('stream proxy — waits for the page-load refresh', () => {
  it('re-reads the row when a refresh of its episode was in flight', async () => {
    refresher.waitForPending.mockResolvedValue(true)
    getEpisodeSourceById
      .mockResolvedValueOnce(rowWith(STALE_URL))
      .mockResolvedValueOnce(rowWith(FRESH_URL))
    const path = manifestPath()

    await streamingService.handleStreamRequest(request(path), path)

    expect(refresher.waitForPending).toHaveBeenCalledWith(9)
    expect(fetchedUrls()).toEqual([FRESH_URL])
  })

  it('reads the row once when nothing was in flight', async () => {
    const path = manifestPath()
    await streamingService.handleStreamRequest(request(path), path)

    expect(getEpisodeSourceById).toHaveBeenCalledTimes(1)
    expect(fetchedUrls()).toEqual([STALE_URL])
  })
})

describe('stream proxy — refresh on upstream failure', () => {
  it('refreshes the episode and retries with the new link', async () => {
    fetchUpstreamStream
      .mockRejectedValueOnce(expired())
      .mockResolvedValueOnce(playlist())
    getEpisodeSourceById
      .mockResolvedValueOnce(rowWith(STALE_URL))
      .mockResolvedValueOnce(rowWith(FRESH_URL))
    const path = manifestPath()

    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )

    expect(response.status).toBe(200)
    expect(refresher.resolveAll).toHaveBeenCalledWith(
      { malId: 5114, episodeNumber: 7, episodeId: 9 },
      true
    )
    expect(fetchedUrls()).toEqual([STALE_URL, FRESH_URL])
  })

  it('surfaces the upstream error when the refresh brings the same link', async () => {
    fetchUpstreamStream.mockRejectedValue(expired())
    const path = manifestPath()

    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
    expect(fetchUpstreamStream).toHaveBeenCalledTimes(1)
  })

  it('does not refresh again right after a recent attempt', async () => {
    refresher.wasRefreshedRecently.mockReturnValue(true)
    fetchUpstreamStream.mockRejectedValue(expired())
    const path = manifestPath()

    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
    expect(refresher.resolveAll).not.toHaveBeenCalled()
  })

  it('still retries with a newer link the cache already holds after a recent attempt', async () => {
    refresher.wasRefreshedRecently.mockReturnValue(true)
    fetchUpstreamStream
      .mockRejectedValueOnce(expired())
      .mockResolvedValueOnce(playlist())
    getEpisodeSourceById
      .mockResolvedValueOnce(rowWith(STALE_URL))
      .mockResolvedValueOnce(rowWith(FRESH_URL))
    const path = manifestPath()

    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )

    expect(response.status).toBe(200)
    expect(refresher.resolveAll).not.toHaveBeenCalled()
    expect(fetchedUrls()).toEqual([STALE_URL, FRESH_URL])
  })

  it('retries with the cached newer link even when the refresh itself failed', async () => {
    refresher.resolveAll.mockResolvedValue(false)
    fetchUpstreamStream
      .mockRejectedValueOnce(expired())
      .mockResolvedValueOnce(playlist())
    getEpisodeSourceById
      .mockResolvedValueOnce(rowWith(STALE_URL))
      .mockResolvedValueOnce(rowWith(FRESH_URL))
    const path = manifestPath()

    const response = await streamingService.handleStreamRequest(
      request(path),
      path
    )

    expect(response.status).toBe(200)
  })

  it('does not refresh for a viewer who already left', async () => {
    const controller = new AbortController()
    fetchUpstreamStream.mockImplementation(async () => {
      controller.abort()
      throw expired()
    })
    const path = manifestPath()
    const aborted = new Request(request(path), { signal: controller.signal })

    await expect(
      streamingService.handleStreamRequest(aborted, path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
    expect(refresher.resolveAll).not.toHaveBeenCalled()
  })

  it('never refreshes for a sealed sub-request', async () => {
    fetchUpstreamStream.mockRejectedValue(expired())
    const blob = seal('https://bluelakepine.bayecho.top/m/seg-1.ts')
    const path = `${manifestPath()}/seg/${blob}`

    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
    expect(refresher.waitForPending).not.toHaveBeenCalled()
    expect(refresher.resolveAll).not.toHaveBeenCalled()
  })

  it('leaves non-upstream errors alone', async () => {
    fetchUpstreamStream.mockRejectedValue(new Error('boom'))
    const path = manifestPath()

    await expect(
      streamingService.handleStreamRequest(request(path), path)
    ).rejects.toThrow('boom')
    expect(refresher.resolveAll).not.toHaveBeenCalled()
  })
})
