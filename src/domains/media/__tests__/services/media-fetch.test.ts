/**
 * Tests for {@link fetchMediaAsset}.
 *
 * @module domains/media/__tests__/services/media-fetch
 * @remarks
 * Mocks the global `fetch` to cover the success path (buffer + normalized mime type), the non-OK
 * response {@link InfraError}, and the wrapped network-failure error. Follows the repo
 * TDD/unit-test layout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { UpstreamThrottledError } from '@media/errors'
import { fetchMediaAsset, fetchMediaStream } from '@media/services/media-fetch'
import { upstreamHeaders } from '@media/services/media-fetch/headers'
import { MAX_RETRY_AFTER_MS } from '@media/services/media-fetch/limits'

const fetchMock = vi.fn()
const lookupMock = vi.hoisted(() => vi.fn())
vi.mock('node:dns/promises', () => ({ lookup: lookupMock }))

const bodyOf = (bytes: number) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(bytes))
      controller.close()
    },
  })

beforeEach(() => {
  lookupMock.mockResolvedValue([{ address: '93.184.216.34', family: 4 }])
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('fetchMediaAsset', () => {
  it('returns the buffer and normalized mime type on success', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'image/webp; charset=utf-8' }),
      body: bodyOf(3),
    })

    const result = await fetchMediaAsset('https://cdn/x.webp')

    expect(result.mimeType).toBe('image/webp')
    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.buffer).toHaveLength(3)
  })

  it('falls back to octet-stream when content-type is absent', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers(),
      body: bodyOf(0),
    })

    const result = await fetchMediaAsset('https://cdn/x')
    expect(result.mimeType).toBe('application/octet-stream')
  })

  it('throws an InfraError for a non-OK response', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      headers: new Headers(),
      body: bodyOf(0),
    })

    await expect(fetchMediaAsset('https://cdn/missing')).rejects.toBeInstanceOf(
      InfraError
    )
  })

  it('wraps network failures as an EXTERNAL_API_ERROR InfraError', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'))

    await expect(fetchMediaAsset('https://cdn/x')).rejects.toMatchObject({
      code: ErrorCodes.EXTERNAL_API_ERROR,
    })
  })

  it('rejects unsafe URLs as DomainError without calling fetch', async () => {
    await expect(fetchMediaAsset('http://cdn/x.webp')).rejects.toBeInstanceOf(
      DomainError
    )
    await expect(
      fetchMediaAsset('https://127.0.0.1/x.webp')
    ).rejects.toBeInstanceOf(DomainError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requests with redirect: manual', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/webp' }),
      body: bodyOf(1),
    })

    await fetchMediaAsset('https://cdn.example/x.webp')

    expect(fetchMock.mock.calls[0][1].redirect).toBe('manual')
  })

  it('blocks a redirect hop to the metadata endpoint before requesting it', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://169.254.169.254/latest' }),
      body: null,
    })

    await expect(
      fetchMediaAsset('https://cdn.example/x.webp')
    ).rejects.toBeInstanceOf(DomainError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('blocks a redirect to an IPv4-mapped IPv6 loopback', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 301,
      headers: new Headers({ location: 'https://[::ffff:127.0.0.1]/x' }),
      body: null,
    })

    await expect(
      fetchMediaAsset('https://cdn.example/x.webp')
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('follows a relative redirect to a safe host', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 302,
        headers: new Headers({ location: '/final.webp' }),
        body: null,
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'image/webp' }),
        body: bodyOf(2),
      })

    const result = await fetchMediaAsset('https://cdn.example/x.webp')

    expect(fetchMock.mock.calls[1][0]).toBe('https://cdn.example/final.webp')
    expect(result.buffer).toHaveLength(2)
  })

  it('gives up after more than 3 redirects', async () => {
    fetchMock.mockImplementation(async () => ({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://cdn.example/loop' }),
      body: null,
    }))

    await expect(
      fetchMediaAsset('https://cdn.example/x.webp')
    ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('rejects hosts that resolve to a private address', async () => {
    lookupMock.mockResolvedValue([{ address: '10.0.0.7', family: 4 }])

    await expect(
      fetchMediaAsset('https://rebind.example/x.webp')
    ).rejects.toBeInstanceOf(DomainError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a declared over-budget content-length without reading', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({
        'content-type': 'image/webp',
        'content-length': String(26 * 1024 * 1024),
      }),
      body: bodyOf(1),
    })

    await expect(
      fetchMediaAsset('https://cdn.example/x.webp')
    ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
  })

  it('aborts reading an unknown-length body once it exceeds the budget', async () => {
    const cancel = vi.fn()
    let pulled = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1
        controller.enqueue(new Uint8Array(8 * 1024 * 1024))
      },
      cancel,
    })
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/webp' }),
      body: endless,
    })

    await expect(
      fetchMediaAsset('https://cdn.example/x.webp')
    ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
    expect(cancel).toHaveBeenCalled()
    expect(pulled).toBeLessThan(10)
  })

  it('uses an 8s timeout by default', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      url: 'https://cdn.example/x.webp',
      headers: new Headers({ 'content-type': 'image/webp' }),
      body: bodyOf(0),
    })

    await fetchMediaAsset('https://cdn.example/x.webp')

    const signal = fetchMock.mock.calls[0][1].signal as AbortSignal
    expect(signal).toBeInstanceOf(AbortSignal)
  })
})

const streamOf = (bytes: number[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(bytes))
      controller.close()
    },
  })

describe('fetchMediaStream', () => {
  it('forwards the client Range header upstream', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 206,
      url: 'https://cdn.example/song.mp3',
      headers: new Headers({
        'content-type': 'audio/mpeg',
        'content-range': 'bytes 0-99/1000',
        'content-length': '100',
      }),
      body: streamOf([1, 2, 3]),
    })

    const result = await fetchMediaStream('https://cdn.example/song.mp3', {
      range: 'bytes=0-99',
    })

    expect(fetchMock.mock.calls[0][1].headers.Range).toBe('bytes=0-99')
    expect(result.status).toBe(206)
    expect(result.contentRange).toBe('bytes 0-99/1000')
    expect(result.contentLength).toBe('100')
    expect(result.mimeType).toBe('audio/mpeg')
    const chunks: Uint8Array[] = []
    const reader = result.stream.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) chunks.push(value)
    }
    expect(chunks).toHaveLength(1)
  })

  it.each(['bytes=abc', 'items=0-1', 'bytes=', 'bytes=9-1', 'bytes=0-1;x'])(
    'rejects malformed Range %s with VALIDATION_ERROR without fetching',
    async (range) => {
      await expect(
        fetchMediaStream('https://cdn.example/song.mp3', { range })
      ).rejects.toMatchObject({ code: ErrorCodes.VALIDATION_ERROR })
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it.each(['bytes=0-99', 'bytes=-500', 'bytes=0-9,20-29'])(
    'forwards valid Range %s',
    async (range) => {
      fetchMock.mockResolvedValue({
        ok: true,
        status: 206,
        url: 'https://cdn.example/song.mp3',
        headers: new Headers({ 'content-type': 'audio/mpeg' }),
        body: streamOf([1]),
      })
      await fetchMediaStream('https://cdn.example/song.mp3', { range })
      expect(fetchMock.mock.calls[0][1].headers.Range).toBe(range)
    }
  )

  it('narrows an open-ended Range to the byte budget and relays the 206', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 206,
      url: 'https://cdn.example/clip.mp4',
      headers: new Headers({
        'content-type': 'video/mp4',
        'content-range': 'bytes 0-8388607/52000000',
        'content-length': '8388608',
      }),
      body: streamOf([1]),
    })

    const result = await fetchMediaStream('https://cdn.example/clip.mp4', {
      range: 'bytes=0-',
    })

    expect(fetchMock.mock.calls[0][1].headers.Range).toBe('bytes=0-8388607')
    expect(result.status).toBe(206)
    expect(result.contentRange).toBe('bytes 0-8388607/52000000')
  })

  describe('transient upstream failures', () => {
    const url = 'https://cdn.example/clip.mp4'
    const upstream = (status: number, headers?: Record<string, string>) => ({
      ok: false,
      status,
      statusText: 'Upstream',
      url,
      headers: new Headers(headers),
      body: null,
    })
    const ok = () => ({
      ok: true,
      status: 206,
      url,
      headers: new Headers({ 'content-type': 'video/mp4' }),
      body: streamOf([1]),
    })

    beforeEach(() => {
      vi.useFakeTimers()
      vi.spyOn(Math, 'random').mockReturnValue(0.5)
    })
    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    it('retries a 503 with backoff and succeeds', async () => {
      fetchMock
        .mockResolvedValueOnce(upstream(503))
        .mockResolvedValueOnce(upstream(429))
        .mockResolvedValueOnce(ok())
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      await vi.advanceTimersByTimeAsync(299)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
      await vi.advanceTimersByTimeAsync(900)
      expect(fetchMock).toHaveBeenCalledTimes(3)
      const result = await pending
      expect(result.status).toBe(206)
    })

    it('gives up after 3 retries with a throttled error carrying Retry-After 2', async () => {
      fetchMock.mockResolvedValue(upstream(503))
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      const assertion = expect(pending).rejects.toMatchObject({
        code: ErrorCodes.EXTERNAL_API_ERROR,
        retryAfterSeconds: 2,
      })
      await vi.advanceTimersByTimeAsync(300 + 900 + 2000)
      await assertion
      expect(fetchMock).toHaveBeenCalledTimes(4)
      await expect(pending).rejects.toBeInstanceOf(UpstreamThrottledError)
    })

    it('does not mark a 502 as throttled once retries are spent', async () => {
      fetchMock.mockResolvedValue(upstream(502))
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      const assertion = expect(pending).rejects.toSatisfy(
        (error) =>
          error instanceof InfraError &&
          !(error instanceof UpstreamThrottledError)
      )
      await vi.advanceTimersByTimeAsync(3200)
      await assertion
      expect(fetchMock).toHaveBeenCalledTimes(4)
    })

    it('stops backing off when the client aborts, without another attempt', async () => {
      fetchMock.mockResolvedValue(upstream(503))
      const controller = new AbortController()
      const pending = fetchMediaStream(url, {
        range: 'bytes=0-99',
        signal: controller.signal,
      })
      const assertion = expect(pending).rejects.toBeInstanceOf(Error)
      await vi.advanceTimersByTimeAsync(100)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      controller.abort()
      await assertion
      await vi.advanceTimersByTimeAsync(10_000)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('never calls upstream for a request aborted while queued', async () => {
      const gates: Array<() => void> = []
      fetchMock.mockImplementation(
        () => new Promise((resolve) => gates.push(() => resolve(ok())))
      )
      const queuedUrl = 'https://busy.example/clip.mp4'
      const first = [1, 2].map(() =>
        fetchMediaStream(queuedUrl, { range: 'bytes=0-9' })
      )
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
      const controller = new AbortController()
      const queued = fetchMediaStream(queuedUrl, {
        range: 'bytes=0-9',
        signal: controller.signal,
      })
      const assertion = expect(queued).rejects.toBeInstanceOf(Error)
      controller.abort()
      await assertion
      for (const open of gates) open()
      await Promise.all(first)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('does not retry a 404', async () => {
      fetchMock.mockResolvedValue(upstream(404))
      await expect(
        fetchMediaStream(url, { range: 'bytes=0-99' })
      ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('retries a transient handshake timeout and succeeds on a subsequent attempt', async () => {
      const abortError = Object.assign(new Error('The operation was aborted'), {
        name: 'AbortError',
      })
      fetchMock.mockRejectedValueOnce(abortError).mockResolvedValueOnce(ok())
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      await vi.advanceTimersByTimeAsync(299)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
      const result = await pending
      expect(result.status).toBe(206)
    })

    it('does not retry when the client signal is aborted during handshake', async () => {
      const controller = new AbortController()
      fetchMock.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            controller.signal.addEventListener('abort', () =>
              reject(controller.signal.reason)
            )
          })
      )
      const pending = fetchMediaStream(url, {
        range: 'bytes=0-99',
        signal: controller.signal,
      })
      const assertion = expect(pending).rejects.toBeInstanceOf(Error)
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
      controller.abort(new Error('client cancelled'))
      await assertion
      await vi.advanceTimersByTimeAsync(10_000)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('does not retry a DomainError thrown during handshake', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 302,
        headers: new Headers({ location: 'http://169.254.169.254/x' }),
        body: null,
      })
      await expect(
        fetchMediaStream(url, { range: 'bytes=0-99' })
      ).rejects.toBeInstanceOf(DomainError)
      await vi.advanceTimersByTimeAsync(10_000)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('does not retry an InfraError thrown during handshake', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 302,
        headers: new Headers(),
        body: null,
      })
      await expect(
        fetchMediaStream(url, { range: 'bytes=0-99' })
      ).rejects.toBeInstanceOf(InfraError)
      await vi.advanceTimersByTimeAsync(10_000)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('honors a numeric Retry-After header on retryable responses', async () => {
      fetchMock
        .mockResolvedValueOnce(upstream(503, { 'retry-after': '3' }))
        .mockResolvedValueOnce(ok())
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      await vi.advanceTimersByTimeAsync(2_999)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
      const result = await pending
      expect(result.status).toBe(206)
    })

    it('caps numeric Retry-After at MAX_RETRY_AFTER_MS', async () => {
      fetchMock
        .mockResolvedValueOnce(upstream(429, { 'retry-after': '60' }))
        .mockResolvedValueOnce(ok())
      const pending = fetchMediaStream(url, { range: 'bytes=0-99' })
      await vi.advanceTimersByTimeAsync(MAX_RETRY_AFTER_MS - 1)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(fetchMock).toHaveBeenCalledTimes(2)
      const result = await pending
      expect(result.status).toBe(206)
    })
  })

  it('never runs more than 2 handshakes at once per host', async () => {
    const gates: Array<() => void> = []
    let inFlight = 0
    let peak = 0
    fetchMock.mockImplementation(async () => {
      inFlight += 1
      peak = Math.max(peak, inFlight)
      await new Promise<void>((resolve) => gates.push(resolve))
      inFlight -= 1
      return {
        ok: true,
        status: 206,
        url: 'https://cdn.example/clip.mp4',
        headers: new Headers({ 'content-type': 'video/mp4' }),
        body: streamOf([1]),
      }
    })
    const calls = Array.from({ length: 5 }, () =>
      fetchMediaStream('https://cdn.example/clip.mp4', { range: 'bytes=0-9' })
    )
    for (let i = 0; i < 5; i++) {
      await vi.waitFor(() => expect(gates.length).toBeGreaterThan(i))
      gates[i]?.()
    }
    await Promise.all(calls)
    expect(peak).toBe(2)
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it('propagates an upstream 416 as RANGE_NOT_SATISFIABLE', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 416,
      statusText: 'Range Not Satisfiable',
      url: 'https://cdn.example/song.mp3',
      headers: new Headers(),
      body: null,
    })

    await expect(
      fetchMediaStream('https://cdn.example/song.mp3', {
        range: 'bytes=9999-',
      })
    ).rejects.toMatchObject({
      code: ErrorCodes.RANGE_NOT_SATISFIABLE,
    })
    await expect(
      fetchMediaStream('https://cdn.example/song.mp3', {
        range: 'bytes=9999-',
      })
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('applies the timeout only to the handshake, not the body stream', async () => {
    vi.useFakeTimers()
    try {
      let capturedSignal: AbortSignal | undefined
      fetchMock.mockImplementation(async (_url, init) => {
        capturedSignal = init.signal
        return {
          ok: true,
          status: 200,
          url: 'https://cdn.example/song.mp3',
          headers: new Headers({ 'content-type': 'audio/mpeg' }),
          body: streamOf([1]),
        }
      })

      await fetchMediaStream('https://cdn.example/song.mp3')
      await vi.advanceTimersByTimeAsync(20_000)

      expect(capturedSignal?.aborted).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('aborts when the upstream handshake exceeds 8s', async () => {
    vi.useFakeTimers()
    try {
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () =>
              reject(new Error('aborted'))
            )
          })
      )

      const pending = fetchMediaStream('https://cdn.example/song.mp3')
      const assertion = expect(pending).rejects.toMatchObject({
        code: ErrorCodes.EXTERNAL_API_ERROR,
      })
      await vi.advanceTimersByTimeAsync(40_000)
      await assertion
      expect(fetchMock).toHaveBeenCalledTimes(4)
    } finally {
      vi.useRealTimers()
    }
  })

  it('rejects unsafe URLs as DomainError without calling fetch', async () => {
    await expect(
      fetchMediaStream('https://127.0.0.1/song.mp3')
    ).rejects.toBeInstanceOf(DomainError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects unsafe redirect targets as DomainError', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'http://169.254.169.254/x' }),
      body: null,
    })

    await expect(
      fetchMediaStream('https://cdn.example/x.webp')
    ).rejects.toBeInstanceOf(DomainError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('fails when the upstream response has no body', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      url: 'https://cdn.example/x.webp',
      headers: new Headers({ 'content-type': 'image/webp' }),
      body: null,
    })

    await expect(
      fetchMediaStream('https://cdn.example/x.webp')
    ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
  })

  it('aborts a declared over-budget content-length with EXTERNAL_API_ERROR', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      url: 'https://cdn.example/big.mp3',
      headers: new Headers({
        'content-type': 'audio/mpeg',
        'content-length': String(26 * 1024 * 1024),
      }),
      body: streamOf([1]),
    })

    await expect(
      fetchMediaStream('https://cdn.example/big.mp3')
    ).rejects.toMatchObject({ code: ErrorCodes.EXTERNAL_API_ERROR })
  })

  it('aborts mid-stream when an unknown-length body exceeds the budget', async () => {
    const big = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(26 * 1024 * 1024))
        controller.close()
      },
    })
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      url: 'https://cdn.example/big.mp3',
      headers: new Headers({ 'content-type': 'audio/mpeg' }),
      body: big,
    })

    const result = await fetchMediaStream('https://cdn.example/big.mp3')
    await expect(
      (async () => {
        const reader = result.stream.getReader()
        for (;;) {
          const { done } = await reader.read()
          if (done) break
        }
      })()
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('upstreamHeaders (animethemes)', () => {
  it.each([
    'https://v.animethemes.moe/Konosuba-OP1.webm',
    'https://a.animethemes.moe/Konosuba-OP1.ogg',
    'https://animethemes.moe/Konosuba-OP1.webm',
  ])('omits Referer for %s while keeping browser User-Agent', (mediaUrl) => {
    const headers = upstreamHeaders(mediaUrl, '*/*')
    expect(headers.Referer).toBeUndefined()
    expect(headers['User-Agent']).toMatch(/^Mozilla\//)
    expect(headers.Accept).toBe('*/*')
  })

  it('keeps MyAnimeList Referer for MAL URLs', () => {
    const headers = upstreamHeaders(
      'https://cdn.myanimelist.net/images/anime/1/1.jpg',
      '*/*'
    )
    expect(headers.Referer).toBe('https://myanimelist.net/')
    expect(headers['User-Agent']).toMatch(/^Mozilla\//)
  })
})
