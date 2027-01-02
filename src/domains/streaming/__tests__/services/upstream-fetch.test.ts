/**
 * Unit tests for the upstream stream fetch util.
 *
 * @module domains/streaming/__tests__/services/upstream-fetch
 * @remarks
 * All upstream traffic is mocked (`fetch` stubbed, DNS validator stubbed) —
 * no test hits the real upstream or miruro. Covers: HLS routed through the
 * keeply proxy (sealed upstream + sealed referer, s1→s2 serve-time fallback),
 * subtitles fetched direct with the per-host headers, Range passthrough, and
 * the typed error posture.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

vi.mock('@shared/utils/safe-external-url', () => ({
  assertSafeExternalUrl: () => {},
  assertSafeExternalUrlResolved: async () => {},
}))

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

// The production transport pins sockets to validated IPs (covered by its own
// suite); here it delegates to the stubbed global fetch.
vi.mock('@streaming/services/upstream-fetch/pinned-fetch', () => ({
  pinnedFetch: (...args: Parameters<typeof fetch>) => fetch(...args),
}))

const { fetchUpstreamStream } =
  await import('@streaming/services/upstream-fetch')
const { resetKeeplyHealthForTests } =
  await import('@streaming/services/upstream-fetch/keeply-fetch')

const ECHOMEADOW_MASTER =
  'https://echomeadow.glowmoon.top/m/AdxaUegfVML_8Bn6O2mz15.m3u8'
const ECHOMEADOW_SUBS =
  'https://echomeadow.glowmoon.top/a/49f17c664335f66a2b8e3a625d58955e14dd7d41b57570d3d508de0355b08c146.jpeg'
const ECHOMEADOW_HEADERS = {
  Referer: 'https://strm.cx/',
  Origin: 'https://strm.cx/',
}

const jsonResponse = (
  body: string,
  init: { status?: number; headers?: Record<string, string> } = {}
) =>
  new Response(body, {
    status: init.status ?? 200,
    headers: init.headers ?? {},
  })

beforeEach(() => {
  envMock.env.MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'
  resetKeeplyHealthForTests()
  fetchMock.mockReset()
  fetchMock.mockImplementation(async () => jsonResponse('data'))
})

describe('fetchUpstreamStream — HLS via keeply', () => {
  it('routes a playlist through s1 with the sealed upstream and referer', async () => {
    await fetchUpstreamStream({
      url: ECHOMEADOW_MASTER,
      kind: 'pl',
      headers: ECHOMEADOW_HEADERS,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [fetchedUrl, init] = fetchMock.mock.calls[0]
    expect(String(fetchedUrl)).toMatch(
      /^https:\/\/s1\.keeply\.top\/.+\/pl\.m3u8$/
    )
    expect(String(fetchedUrl)).toContain('~')
    expect(init.redirect).toBe('manual')
    expect(init.headers.Referer).toBe('https://strm.cx/')
  })

  it('falls back to the s2 mirror when s1 answers a 5xx and skips s1 while cooling', async () => {
    fetchMock
      .mockImplementationOnce(async () => jsonResponse('err', { status: 503 }))
      .mockImplementationOnce(async () => jsonResponse('ok'))
      .mockImplementationOnce(async () => jsonResponse('ok-direct-s2'))
    const response = await fetchUpstreamStream({
      url: ECHOMEADOW_MASTER,
      kind: 'pl',
      headers: ECHOMEADOW_HEADERS,
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toMatch(
      /^https:\/\/s2\.keeply\.top\//
    )
    expect(response.status).toBe(200)

    const next = await fetchUpstreamStream({
      url: ECHOMEADOW_MASTER,
      kind: 'seg',
      headers: ECHOMEADOW_HEADERS,
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(String(fetchMock.mock.calls[2][0])).toMatch(
      /^https:\/\/s2\.keeply\.top\//
    )
    expect(next.status).toBe(200)
  })

  it('does not retry s2 when the caller signal is already aborted', async () => {
    const controller = new AbortController()
    fetchMock.mockImplementationOnce(async () => {
      controller.abort()
      throw new DOMException('aborted', 'AbortError')
    })
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_MASTER,
        kind: 'seg',
        headers: ECHOMEADOW_HEADERS,
        signal: controller.signal,
      })
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not cool s2 when the caller leaves during the fallback', async () => {
    const controller = new AbortController()
    const target = {
      url: ECHOMEADOW_MASTER,
      kind: 'seg' as const,
      headers: ECHOMEADOW_HEADERS,
    }
    fetchMock
      .mockImplementationOnce(async () => jsonResponse('err', { status: 503 }))
      .mockImplementationOnce(async () => {
        controller.abort()
        throw new DOMException('aborted', 'AbortError')
      })
      .mockImplementation(async () => jsonResponse('ok'))
    await expect(
      fetchUpstreamStream({ ...target, signal: controller.signal })
    ).rejects.toMatchObject({ code: 'STREAM_UPSTREAM_ERROR' })

    await fetchUpstreamStream(target)
    expect(String(fetchMock.mock.calls[2][0])).toMatch(
      /^https:\/\/s2\.keeply\.top\//
    )
  })

  it('falls back to s2 when the s1 transport fails', async () => {
    fetchMock
      .mockImplementationOnce(async () => {
        throw new Error('connect ECONNREFUSED')
      })
      .mockImplementationOnce(async () => jsonResponse('ok'))
    const response = await fetchUpstreamStream({
      url: ECHOMEADOW_MASTER,
      kind: 'pl',
      headers: ECHOMEADOW_HEADERS,
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toMatch(/^https:\/\/s2\./)
    expect(response.status).toBe(200)
  })

  it('throws the typed upstream error on 4xx without trying s2', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse('no', { status: 403 })
    )
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_MASTER,
        kind: 'seg',
        headers: ECHOMEADOW_HEADERS,
      })
    ).rejects.toMatchObject({
      name: 'InfraError',
      code: 'STREAM_UPSTREAM_ERROR',
      details: { url: ECHOMEADOW_MASTER, status: 403 },
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('wraps failures on both mirrors in the typed upstream error', async () => {
    fetchMock.mockImplementation(async () => {
      throw new Error('network down')
    })
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_MASTER,
        kind: 'pl',
        headers: ECHOMEADOW_HEADERS,
      })
    ).rejects.toMatchObject({
      name: 'InfraError',
      code: 'STREAM_UPSTREAM_ERROR',
    })
  })

  it('forwards the client Range header upstream', async () => {
    await fetchUpstreamStream({
      url: ECHOMEADOW_MASTER,
      kind: 'seg',
      headers: ECHOMEADOW_HEADERS,
      range: 'bytes=100-199',
    })
    expect(fetchMock.mock.calls[0][1].headers.Range).toBe('bytes=100-199')
  })

  it('rejects a malformed Range header before any network call', async () => {
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_MASTER,
        kind: 'seg',
        headers: ECHOMEADOW_HEADERS,
        range: 'bytes=bogus',
      })
    ).rejects.toThrow(/Range/)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('fetchUpstreamStream — subtitles direct', () => {
  it('fetches the disguised .jpeg subtitle directly with strm.cx headers', async () => {
    await fetchUpstreamStream({
      url: ECHOMEADOW_SUBS,
      kind: 'vtt',
      headers: ECHOMEADOW_HEADERS,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [fetchedUrl, init] = fetchMock.mock.calls[0]
    expect(String(fetchedUrl)).toBe(ECHOMEADOW_SUBS)
    expect(init.headers).toEqual(
      expect.objectContaining({
        Referer: 'https://strm.cx/',
        Origin: 'https://strm.cx/',
      })
    )
  })
})

describe('fetchUpstreamStream — dead subtitle files', () => {
  it('answers a 4xx subtitle with the non-retryable typed error', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse('gone', { status: 404 })
    )
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_SUBS,
        kind: 'vtt',
        headers: ECHOMEADOW_HEADERS,
      })
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_SUBTITLE_UNAVAILABLE',
      details: { status: 404 },
    })
  })

  it('keeps a 5xx subtitle as the retryable upstream error', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse('boom', { status: 502 })
    )
    await expect(
      fetchUpstreamStream({
        url: ECHOMEADOW_SUBS,
        kind: 'vtt',
        headers: ECHOMEADOW_HEADERS,
      })
    ).rejects.toMatchObject({
      name: 'InfraError',
      code: 'STREAM_UPSTREAM_ERROR',
    })
  })
})

describe('fetchUpstreamStream — already-proxied targets', () => {
  it('fetches a keeply-host target directly with keeply headers', async () => {
    await fetchUpstreamStream({
      url: 'https://s1.keeply.top/zTlM7GtoUrCgk4IJEESVkQ/pl.m3u8',
      kind: 'pl',
      headers: { Referer: 'https://strm.cx/' },
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'https://s1.keeply.top/zTlM7GtoUrCgk4IJEESVkQ/pl.m3u8'
    )
    expect(fetchMock.mock.calls[0][1].headers.Referer).toBe('https://strm.cx/')
  })
})

describe('fetchUpstreamStream — direct HLS transport', () => {
  it('fetches the target URL directly with headers when direct is true and never calls keeply', async () => {
    const playmudosUrl = 'https://nika.playmudos.com/stream/ep1/master.m3u8'
    const playmudosHeaders = {
      Referer: 'https://jkanime.net/',
      Origin: 'https://jkanime.net',
    }
    await fetchUpstreamStream({
      url: playmudosUrl,
      kind: 'pl',
      headers: playmudosHeaders,
      range: 'bytes=0-1023',
      direct: true,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [fetchedUrl, init] = fetchMock.mock.calls[0]
    expect(String(fetchedUrl)).toBe(playmudosUrl)
    expect(String(fetchedUrl)).not.toContain('keeply')
    expect(init.headers).toEqual(
      expect.objectContaining({
        Referer: 'https://jkanime.net/',
        Origin: 'https://jkanime.net',
        Range: 'bytes=0-1023',
      })
    )
  })
})

describe('fetchUpstreamStream — host guard', () => {
  it('rejects blocked hosts (miruro.tv, IP literals) before any network call', async () => {
    await expect(
      fetchUpstreamStream({
        url: 'https://miruro.tv/m/x.m3u8',
        kind: 'pl',
        headers: {},
      })
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_HOST_NOT_ALLOWED',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects an IP literal and an internal name before any network call', async () => {
    for (const url of [
      'http://169.254.169.254/latest/meta-data',
      'https://127.0.0.1/a.vtt',
      'https://db.internal/a.vtt',
    ]) {
      await expect(
        fetchUpstreamStream({ url, kind: 'vtt', headers: {} })
      ).rejects.toMatchObject({ code: 'STREAM_HOST_NOT_ALLOWED' })
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('fetchUpstreamStream — rotated hosts without a tuned entry', () => {
  const ROTATED_VTT = 'https://cobaltocean48.newcdn.top/a/sub.jpeg'

  it('serves a new host on the first try when the row headers are accepted', async () => {
    await fetchUpstreamStream({
      url: ROTATED_VTT,
      kind: 'vtt',
      headers: { Referer: 'https://megaplay.buzz/' },
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Referer).toBe('https://megaplay.buzz/')
    expect(init.headers.Origin).toBe('https://megaplay.buzz')
  })

  it('recovers from a 403 by trying the trusted referers and remembers the winner', async () => {
    const host = 'rotated-learn.newcdn.top'
    const url = `https://${host}/a/sub.jpeg`
    fetchMock.mockImplementation(async (_u: string, init: RequestInit) => {
      const referer = (init.headers as Record<string, string>).Referer
      return referer === 'https://megaplay.buzz/'
        ? jsonResponse('vtt')
        : jsonResponse('', { status: 403 })
    })

    const first = await fetchUpstreamStream({
      url,
      kind: 'vtt',
      headers: { Referer: 'https://krussdomi.com/' },
    })
    expect(first.status).toBe(200)
    const attempts = fetchMock.mock.calls.map(
      ([, init]) => (init.headers as Record<string, string>).Referer
    )
    expect(attempts).toEqual([
      'https://krussdomi.com/',
      'https://strm.cx/',
      'https://megaplay.buzz/',
    ])

    fetchMock.mockClear()
    await fetchUpstreamStream({
      url,
      kind: 'vtt',
      headers: { Referer: 'https://krussdomi.com/' },
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][1].headers.Referer).toBe(
      'https://megaplay.buzz/'
    )
  })

  it.each([
    [
      'gives up with the typed upstream error when every referer is rejected',
      403,
      'https://rotated-denied.newcdn.top/a/sub.jpeg',
      {},
      4,
    ],
    [
      'does not retry on non-403 failures',
      404,
      'https://rotated-404.newcdn.top/a/sub.jpeg',
      {},
      1,
    ],
    [
      'never retries a tuned host: its measured headers stay authoritative',
      403,
      ECHOMEADOW_SUBS,
      ECHOMEADOW_HEADERS,
      1,
    ],
  ])('%s', async (_title, status, url, headers, calls) => {
    fetchMock.mockImplementation(async () => jsonResponse('', { status }))

    await expect(
      fetchUpstreamStream({ url, kind: 'vtt', headers })
    ).rejects.toMatchObject({ code: 'STREAM_SUBTITLE_UNAVAILABLE' })
    expect(fetchMock).toHaveBeenCalledTimes(calls)
  })

  it('skips the ladder for a host that just rejected every profile', async () => {
    fetchMock.mockImplementation(async () => jsonResponse('', { status: 403 }))
    const url = 'https://rotated-cooldown.newcdn.top/a/sub.jpeg'

    await expect(
      fetchUpstreamStream({ url, kind: 'vtt', headers: {} })
    ).rejects.toMatchObject({ code: 'STREAM_SUBTITLE_UNAVAILABLE' })
    expect(fetchMock).toHaveBeenCalledTimes(4)

    fetchMock.mockClear()
    await expect(
      fetchUpstreamStream({ url, kind: 'vtt', headers: {} })
    ).rejects.toMatchObject({ code: 'STREAM_SUBTITLE_UNAVAILABLE' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
