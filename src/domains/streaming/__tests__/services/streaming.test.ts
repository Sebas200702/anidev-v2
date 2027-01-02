/**
 * Unit tests for the streaming orchestration service (route-facing contract).
 *
 * @module domains/streaming/__tests__/services/streaming
 * @remarks
 * Drives the real crypto, signing, hosts and playlist units; the repository
 * and the upstream fetch are mocked. Covers the signature gate, the
 * STREAM_NOT_CONFIGURED posture, the DB lookup contract, the headers-jsonb
 * merge, playlist rewriting, Range passthrough and VTT normalization.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef' as
      string | undefined,
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const getEpisodeSourceById = vi.fn()
const getEpisodeSourcesByEpisodeId = vi.fn()
const getEpisodeSubtitlesByEpisodeId = vi.fn()
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: {
    getEpisodeSourceById,
    getEpisodeSourcesByEpisodeId,
    getEpisodeSubtitlesByEpisodeId,
  },
}))

const getFailureCounts = vi.fn()
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: {
    getByEpisodeId: vi.fn().mockResolvedValue(undefined),
  },
}))
vi.mock('@streaming/cache/source-health', () => ({
  getFailureCounts,
  markSourceFailed: vi.fn(),
}))

const fetchUpstreamStream = vi.fn()
vi.mock('@streaming/services/upstream-fetch', () => ({ fetchUpstreamStream }))

const normalizePlaylistQuality = vi.fn()
vi.mock('@streaming/services/variant-probe', () => ({
  normalizePlaylistQuality,
  createHeadFetch: vi.fn(() => vi.fn()),
}))

const { streamingService, parseStreamPath } =
  await import('@streaming/services/streaming')
const { signStreamSource } = await import('@streaming/signing')
const { seal } = await import('@streaming/crypto')

const MASTER_URL =
  'https://echomeadow.glowmoon.top/m/AdxaUegfVML_8Bn6O2mz15-ueT-J2_lL50obYGnQccG1YAiLHBX_cdgLk4rNIm.m3u8'
const SUBS_URL =
  'https://echomeadow.glowmoon.top/a/49f17c664335f66a2b8e3a625d58955e14dd7d41b57570d3d508de0355b08c146.jpeg'

const signedPath = (sourceId = '9.sun.sub') => {
  // Future expiry so verifyStreamSignature's expiry gate never fires here;
  // the dedicated expired-signature test pins the past-expiry posture.
  const expiry = String(Math.floor(Date.now() / 1000) + 3600)
  return {
    expiry,
    hmac: signStreamSource(sourceId, expiry),
    manifest: `${sourceId}/${expiry}/${signStreamSource(sourceId, expiry)}`,
  }
}

const manifestRequest = (path: string, range?: string): Request =>
  new Request(`http://localhost:4321/api/stream/${path}`, {
    headers: range ? { Range: range } : {},
  })

beforeEach(() => {
  envMock.env.STREAM_SIGNING_SECRET =
    'test-stream-signing-secret-0123456789abcdef'
  envMock.env.MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'
  getEpisodeSourceById.mockReset()
  getEpisodeSourcesByEpisodeId.mockReset()
  getEpisodeSubtitlesByEpisodeId.mockReset()
  fetchUpstreamStream.mockReset()
  normalizePlaylistQuality.mockReset()
  normalizePlaylistQuality.mockImplementation(async ({ text }) => text)
  getFailureCounts.mockReset()
  getFailureCounts.mockResolvedValue(new Map())
  getEpisodeSourcesByEpisodeId.mockResolvedValue([])
  getEpisodeSubtitlesByEpisodeId.mockResolvedValue([])
  getEpisodeSourceById.mockResolvedValue({
    id: '9.sun.sub',
    src: seal(MASTER_URL),
    headers: null,
  })
  fetchUpstreamStream.mockResolvedValue(
    new Response('#EXTM3U\nseg-1.ts\n', {
      status: 200,
      headers: { 'Content-Type': 'application/vnd.apple.mpegurl' },
    })
  )
})

const SHORT_HMAC = 'ab'
const HMAC = 'a'.repeat(64)

describe('parseStreamPath', () => {
  it('parses the manifest shape', () => {
    expect(parseStreamPath(`9.sun.sub/1700086400/${HMAC}`)).toEqual({
      sourceId: '9.sun.sub',
      expiry: '1700086400',
      hmac: HMAC,
      kind: null,
      blob: null,
    })
  })

  it('parses the rewritten sub-request shape', () => {
    expect(
      parseStreamPath(`9.sun.sub/1700086400/${HMAC}/seg/zTlM7GtoUrCgk4IJEESVkQ`)
    ).toEqual({
      sourceId: '9.sun.sub',
      expiry: '1700086400',
      hmac: HMAC,
      kind: 'seg',
      blob: 'zTlM7GtoUrCgk4IJEESVkQ',
    })
  })

  it('rejects malformed shapes with a validation error', () => {
    expect(() => parseStreamPath('42/1700086400')).toThrow(
      /Invalid stream path/
    )
    expect(() => parseStreamPath('42/1700086400')).toThrow(
      /Invalid stream path/
    )
    expect(() => parseStreamPath(`9.sun.sub/1700086400/${HMAC}/pl`)).toThrow(
      /Invalid stream path/
    )
    expect(() =>
      parseStreamPath(`9.sun.sub/1700086400/${HMAC}/pl/seg/x`)
    ).toThrow(/Invalid stream path/)
    expect(() => parseStreamPath(`42/1700086400/${HMAC}`)).toThrow(
      /Invalid stream path/
    )
    expect(() => parseStreamPath(`x/1700086400/${HMAC}`)).toThrow(
      /Invalid stream path/
    )
    expect(() => parseStreamPath(`9.sun.sub/abc/${HMAC}`)).toThrow(
      /Invalid stream path/
    )
    expect(() => parseStreamPath(`9.sun.sub/1700086400/${SHORT_HMAC}`)).toThrow(
      /Invalid stream path/
    )
    expect(() =>
      parseStreamPath(`9.sun.sub/1700086400/${HMAC}/wat/blob`)
    ).toThrow(/Invalid stream path/)
  })
})

describe('streamingService.handleStreamRequest — configuration gate', () => {
  it('returns the typed not-configured error when the signing secret is unset', async () => {
    envMock.env.STREAM_SIGNING_SECRET = undefined
    // The gate fires before parsing/signing, so any well-formed path works.
    const manifest = `9.sun.sub/${Math.floor(Date.now() / 1000) + 3600}/${'a'.repeat(64)}`
    await expect(
      streamingService.handleStreamRequest(manifestRequest(manifest), manifest)
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_NOT_CONFIGURED',
    })
    expect(getEpisodeSourceById).not.toHaveBeenCalled()
  })
})

describe('streamingService.handleStreamRequest — signature gate', () => {
  it('rejects a tampered hmac with the typed 401 error', async () => {
    const { manifest } = signedPath()
    // Flip the last hex digit to a different one: a fixed '0' is a no-op when
    // the HMAC already ends in '0' (1 in 16 signatures), which made this flaky.
    const flipped = manifest.endsWith('0') ? '1' : '0'
    const tampered = `${manifest.slice(0, -1)}${flipped}`
    await expect(
      streamingService.handleStreamRequest(manifestRequest(tampered), tampered)
    ).rejects.toMatchObject({ name: 'DomainError', code: 'SIGNATURE_INVALID' })
    expect(getEpisodeSourceById).not.toHaveBeenCalled()
  })

  it('rejects a signature minted for another sourceId', async () => {
    const { manifest } = signedPath('9.sun.sub')
    const forged = `9.bee.sub/1700086400/${signStreamSource('9.bee.sub', '1700086400')}`
    await expect(
      streamingService.handleStreamRequest(manifestRequest(manifest), forged)
    ).rejects.toMatchObject({ name: 'DomainError', code: 'SIGNATURE_INVALID' })
  })

  it('rejects an expired signature with the same 401 posture', async () => {
    const past = '1000000000'
    const expired = `9.sun.sub/${past}/${signStreamSource('9.sun.sub', past)}`
    await expect(
      streamingService.handleStreamRequest(manifestRequest(expired), expired)
    ).rejects.toMatchObject({ name: 'DomainError', code: 'SIGNATURE_INVALID' })
  })
})

describe('streamingService.handleStreamRequest — DB lookup contract', () => {
  it('loads the episode_source row by the signed serial id', async () => {
    const { manifest } = signedPath()
    await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(getEpisodeSourceById).toHaveBeenCalledWith('9.sun.sub')
  })

  it('fails with the typed not-found error for an unknown sourceId', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    const { manifest } = signedPath()
    await expect(
      streamingService.handleStreamRequest(manifestRequest(manifest), manifest)
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_SOURCE_NOT_FOUND',
    })
  })

  it('fails with the typed invalid-payload error when src is not sealed material', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: '9.sun.sub',
      src: 'https://raw.provider.example/m/not-sealed.m3u8',
      headers: null,
    })
    const { manifest } = signedPath()
    await expect(
      streamingService.handleStreamRequest(manifestRequest(manifest), manifest)
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_SOURCE_INVALID',
    })
  })
})

describe('streamingService.handleStreamRequest — SSRF guard', () => {
  it('rejects an upstream host outside the allow-list before any fetch', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: '9.sun.sub',
      src: seal('https://miruro.tv/m/never.m3u8'),
      headers: null,
    })
    const { manifest } = signedPath()
    await expect(
      streamingService.handleStreamRequest(manifestRequest(manifest), manifest)
    ).rejects.toMatchObject({
      name: 'DomainError',
      code: 'STREAM_HOST_NOT_ALLOWED',
    })
    expect(fetchUpstreamStream).not.toHaveBeenCalled()
  })
})

describe('streamingService.handleStreamRequest — upstream call', () => {
  it('fetches the manifest upstream with the merged headers and manifest kind', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: '9.sun.sub',
      src: seal(MASTER_URL),
      headers: { Referer: 'https://ultracloud.cc/' },
    })
    const { manifest } = signedPath()
    await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith({
      url: MASTER_URL,
      kind: 'pl',
      headers: {
        Referer: 'https://ultracloud.cc/',
        Origin: 'https://strm.cx/',
      },
      range: undefined,
      signal: expect.any(AbortSignal),
    })
  })

  it('unseals and forwards rewritten sub-request blobs with their kind', async () => {
    const { manifest } = signedPath()
    const blob = seal('https://echomeadow.glowmoon.top/m/seg-1.ts')
    const path = `${manifest}/seg/${blob}`
    await streamingService.handleStreamRequest(
      manifestRequest(path, 'bytes=0-99'),
      path
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith({
      url: 'https://echomeadow.glowmoon.top/m/seg-1.ts',
      kind: 'seg',
      headers: { Referer: 'https://strm.cx/', Origin: 'https://strm.cx/' },
      range: 'bytes=0-99',
      signal: expect.any(AbortSignal),
    })
  })
})

describe('streamingService.handleStreamRequest — response shaping', () => {
  it('rewrites an m3u8 manifest into signed proxy URIs (nothing leaks)', async () => {
    const keeplyUri = `https://s1.keeply.top/${seal(
      'https://echomeadow.glowmoon.top/m/media.m3u8'
    )}~${seal('https://strm.cx/')}/pl.m3u8`
    fetchUpstreamStream.mockResolvedValue(
      new Response(`#EXTM3U\n${keeplyUri}\n720.m3u8\n`, {
        status: 200,
        headers: { 'Content-Type': 'application/vnd.apple.mpegurl' },
      })
    )
    const { manifest } = signedPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    const body = await response.text()
    const [, expiry, hmac] = manifest.split('/')
    expect(response.headers.get('content-type')).toBe(
      'application/vnd.apple.mpegurl'
    )
    // Rewritten URIs inherit this request's expiry and signature.
    const signedPrefix = `/api/stream/9.sun.sub/${expiry}/${hmac}`
    expect(body).toContain(`${signedPrefix}/pl/`)
    expect(body).toContain('#EXTM3U')
    expect(body.split('\n')[0]).toBe('#EXTM3U')
    expect(body).not.toContain('keeply')
    expect(body).not.toContain('echomeadow')
  })

  it('streams non-playlist parts through with Range metadata (206/Content-Range)', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('bytes', {
        status: 206,
        headers: {
          'Content-Type': 'video/mp2t',
          'Content-Range': 'bytes 0-4/100',
          'Content-Length': '5',
        },
      })
    )
    const { manifest } = signedPath()
    const path = `${manifest}/seg/${seal('https://echomeadow.glowmoon.top/m/seg-1.ts')}`
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path, 'bytes=0-4'),
      path
    )
    expect(response.status).toBe(206)
    expect(response.headers.get('content-range')).toBe('bytes 0-4/100')
    expect(response.headers.get('content-length')).toBe('5')
    expect(response.headers.get('content-type')).toBe('video/mp2t')
    expect(response.headers.get('accept-ranges')).toBe('bytes')
  })

  it('normalizes disguised subtitle responses to text/vtt', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: '9.sun.sub',
      src: seal(SUBS_URL),
      headers: null,
    })
    fetchUpstreamStream.mockResolvedValue(
      new Response('WEBVTT\n', {
        status: 200,
        headers: { 'Content-Type': 'image/jpeg' },
      })
    )
    const { manifest } = signedPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(response.headers.get('content-type')).toBe('text/vtt; charset=utf-8')
    const body = await response.text()
    expect(body).toBe('WEBVTT\n')
  })

  it('converts SRT subtitle responses to WEBVTT with text/vtt; charset=utf-8', async () => {
    const srtUrl = 'https://subs5.strem.io/en/download/subencoding-utf8/12345'
    fetchUpstreamStream.mockResolvedValue(
      new Response('1\r\n00:00:01,876 --> 00:00:05,422\r\nHello, Spike!\r\n', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      })
    )
    const { manifest } = signedPath()
    const path = `${manifest}/vtt/${seal(srtUrl)}`
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path),
      path
    )
    expect(response.headers.get('content-type')).toBe('text/vtt; charset=utf-8')
    const body = await response.text()
    expect(body).toBe(
      'WEBVTT\n\n1\n00:00:01.876 --> 00:00:05.422\nHello, Spike!\n'
    )
  })

  it('serves progressive sources (mp4/webm) as byte streams via the segment kind', async () => {
    getEpisodeSourceById.mockResolvedValue({
      id: '9.sun.sub',
      src: seal('https://echomeadow.glowmoon.top/m/episode.mp4'),
      headers: null,
    })
    fetchUpstreamStream.mockResolvedValue(
      new Response('video', {
        status: 200,
        headers: { 'Content-Type': 'video/mp4' },
      })
    )
    const { manifest } = signedPath()
    await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(fetchUpstreamStream).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'seg' })
    )
  })
})

describe('streamingService.getEpisodePlayback', () => {
  it('groups signed sources by sub/dub in repository order and mints signed subtitles', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      {
        id: '9.sun.sub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 10,
      },
      {
        id: '9.bee.sub',
        provider: 'bee',
        serverName: null,
        format: 'hls',
        quality: '720p',
        audio: 'sub',
        priority: 20,
      },
      {
        id: '9.sun.dub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'dub',
        priority: 15,
      },
    ])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      { id: 1, language: 'English', src: SUBS_URL },
      {
        id: 2,
        language: 'Spanish',
        src: 'https://echomeadow.glowmoon.top/a/es.jpeg',
      },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(getEpisodeSourcesByEpisodeId).toHaveBeenCalledWith(10)
    expect(getEpisodeSubtitlesByEpisodeId).toHaveBeenCalledWith(10)
    expect(playback.sub).toHaveLength(2)
    expect(playback.sub.map((s) => s.id)).toEqual(['9.sun.sub', '9.bee.sub'])
    expect(playback.sub[0]).toMatchObject({
      id: '9.sun.sub',
      provider: 'sun',
      serverName: 'VidSrc',
      format: 'hls',
      quality: '1080p',
      priority: 10,
      audioLanguage: 'ja',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    })
    expect(playback.sub[0].url).toMatch(
      /^\/api\/stream\/9\.sun\.sub\/\d+\/[0-9a-f]{64}$/
    )

    expect(playback.dub).toHaveLength(1)
    expect(playback.dub[0]).toMatchObject({
      id: '9.sun.dub',
      audioLanguage: 'en',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    })
    expect(playback.dub[0].url).toMatch(
      /^\/api\/stream\/9\.sun\.dub\/\d+\/[0-9a-f]{64}$/
    )

    expect(playback.subtitles).toHaveLength(2)
    expect(playback.subtitles[0]).toMatchObject({
      id: 1,
      language: 'en',
      label: 'English',
    })
    expect(playback.subtitles[1]).toMatchObject({
      id: 2,
      language: 'es',
      label: 'Español',
    })
    const subPath = playback.subtitles[0].url.replace('/api/stream/', '')
    const parsedSub = parseStreamPath(subPath)
    expect(parsedSub.sourceId).toBe('9.sun.sub')
    expect(parsedSub.kind).toBe('vtt')
    expect(parsedSub.blob).toBe(seal(SUBS_URL))
  })

  it('deduplicates subtitles by normalized BCP-47 language and emits jkanime hardsub metadata', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      {
        id: '9.jkanime.sub',
        provider: 'jkanime',
        serverName: 'Stream',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 1,
      },
      {
        id: '9.sun.sub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 2,
      },
    ])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      { id: 10, language: 'spa', src: 'https://subs5.strem.io/es-1.srt' },
      { id: 11, language: 'Spanish', src: 'https://subs5.strem.io/es-2.srt' },
      { id: 12, language: 'pob', src: 'https://subs5.strem.io/pt-br.srt' },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback.sub[0]).toMatchObject({
      id: '9.jkanime.sub',
      provider: 'jkanime',
      audioLanguage: 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
      hasSubtitles: true,
    })
    expect(playback.sub[1]).toMatchObject({
      id: '9.sun.sub',
      provider: 'sun',
      audioLanguage: 'ja',
      subtitleType: 'softsub',
      hardsubLanguage: null,
      hasSubtitles: true,
    })
    expect(playback.subtitles).toHaveLength(2)
    expect(
      playback.subtitles.map((s) => ({
        id: s.id,
        language: s.language,
        label: s.label,
      }))
    ).toEqual([
      { id: 10, language: 'es', label: 'Español' },
      { id: 12, language: 'pt-BR', label: 'Português (Brasil)' },
    ])
  })

  it('keeps one subtitle per source and language, signed with its own source', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      {
        id: '9.kiwi.sub',
        provider: 'kiwi',
        serverName: 'Kiwi',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 1,
      },
      {
        id: '9.arc.sub',
        provider: 'arc',
        serverName: 'Arc',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 2,
      },
    ])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      {
        id: 1,
        provider: 'kiwi',
        language: 'en',
        src: 'https://a.test/kiwi-en.vtt',
      },
      {
        id: 2,
        provider: 'arc',
        language: 'en',
        src: 'https://a.test/arc-en.vtt',
      },
      {
        id: 3,
        provider: 'arc',
        language: 'eng',
        src: 'https://a.test/arc-en2.vtt',
      },
      {
        id: 4,
        provider: 'opensubtitles',
        language: 'es',
        src: 'https://a.test/os-es.srt',
      },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(
      playback.subtitles.map(({ id, provider, language, url }) => ({
        id,
        provider,
        language,
        sourceId: parseStreamPath(url.replace('/api/stream/', '')).sourceId,
      }))
    ).toEqual([
      { id: 1, provider: 'kiwi', language: 'en', sourceId: '9.kiwi.sub' },
      { id: 2, provider: 'arc', language: 'en', sourceId: '9.arc.sub' },
      // A subtitle-only provider has no source of its own: the primary signs it.
      {
        id: 4,
        provider: 'opensubtitles',
        language: 'es',
        sourceId: '9.kiwi.sub',
      },
    ])
  })

  it('uses row audio/hardsub languages and drops unknown subtitle codes', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      {
        id: '9.sun.dub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'dub',
        priority: 1,
        audioLanguage: 'es-419',
        hardsubLanguage: null,
      },
      {
        id: '9.sun.sub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 2,
        audioLanguage: 'ja',
        hardsubLanguage: 'es',
      },
    ])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      { id: 20, language: 'Klingon', src: 'https://subs5.strem.io/k.srt' },
      { id: 21, language: 'tu', src: 'https://subs5.strem.io/tr.srt' },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback.dub[0]).toMatchObject({
      id: '9.sun.dub',
      audioLanguage: 'es-419',
    })
    expect(playback.sub[0]).toMatchObject({
      id: '9.sun.sub',
      subtitleType: 'hardsub',
      hardsubLanguage: 'es',
    })
    expect(playback.subtitles.map((t) => t.language)).toEqual(['tr'])
  })

  it('returns empty playback without querying DB when STREAM_SIGNING_SECRET is unset', async () => {
    envMock.env.STREAM_SIGNING_SECRET = undefined

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback).toEqual({ sub: [], dub: [], subtitles: [] })
    expect(getEpisodeSourcesByEpisodeId).not.toHaveBeenCalled()
    expect(getEpisodeSubtitlesByEpisodeId).not.toHaveBeenCalled()
  })

  it('returns empty subtitles when episode has subtitles but no video sources', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      { id: 1, language: 'English', src: SUBS_URL },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback).toEqual({ sub: [], dub: [], subtitles: [] })
  })

  it('filters out sources whose resolved host is not allow-listed or invalid, without leaking src', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue([
      {
        id: '9.knob.sub',
        provider: 'knob',
        serverName: 'DeadKnob',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 1,
        src: seal('https://dead.knob-cdn.invalid/m/broken.m3u8'),
      },
      {
        id: '9.sun.sub',
        provider: 'sun',
        serverName: 'Corrupt',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 2,
        src: 'not-a-valid-sealed-token',
      },
      {
        id: '9.bee.sub',
        provider: 'bee',
        serverName: 'MegaPlay',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 3,
        src: seal('https://fetch1.nexabloom.top/m/live.m3u8'),
      },
      {
        id: '9.hop.dub',
        provider: 'hop',
        serverName: 'Kruss',
        format: 'hls',
        quality: '720p',
        audio: 'dub',
        priority: 4,
        src: seal('https://hls.krussdomi.com/m/live.m3u8'),
      },
    ])
    getEpisodeSubtitlesByEpisodeId.mockResolvedValue([
      { id: 1, language: 'English', src: SUBS_URL },
    ])

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback.sub.map((s) => s.id)).toEqual(['9.bee.sub'])
    expect(playback.dub.map((s) => s.id)).toEqual(['9.hop.dub'])
    expect(playback.sub[0]).not.toHaveProperty('src')
    expect(playback.dub[0]).not.toHaveProperty('src')
    expect(playback.subtitles).toHaveLength(1)
    const parsedSub = parseStreamPath(
      playback.subtitles[0].url.replace('/api/stream/', '')
    )
    expect(parsedSub.sourceId).toBe('9.bee.sub')
  })
})

describe('streamingService.getEpisodePlayback — source health ordering', () => {
  const rows = [
    {
      id: '9.sun.sub',
      provider: 'sun',
      format: 'hls',
      audio: 'sub',
      priority: 10,
    },
    {
      id: '9.bee.sub',
      provider: 'bee',
      format: 'hls',
      audio: 'sub',
      priority: 20,
    },
    {
      id: '9.sun.dub',
      provider: 'sun',
      format: 'hls',
      audio: 'dub',
      priority: 10,
    },
    {
      id: '9.bee.dub',
      provider: 'bee',
      format: 'hls',
      audio: 'dub',
      priority: 20,
    },
  ].map((row) => ({ ...row, serverName: null, quality: null }))

  it('moves recently failed sources last inside each audio group, never dropping them', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue(rows)
    getFailureCounts.mockResolvedValue(
      new Map([
        ['9.sun.sub', 3],
        ['9.bee.dub', 1],
      ])
    )

    const playback = await streamingService.getEpisodePlayback(10)

    expect(getFailureCounts).toHaveBeenCalledWith(10, [
      '9.sun.sub',
      '9.bee.sub',
      '9.sun.dub',
      '9.bee.dub',
    ])
    expect(playback.sub.map((s) => s.id)).toEqual(['9.bee.sub', '9.sun.sub'])
    expect(playback.dub.map((s) => s.id)).toEqual(['9.sun.dub', '9.bee.dub'])
  })

  it('keeps the order unchanged when every source of a group failed', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue(rows)
    getFailureCounts.mockResolvedValue(
      new Map([
        ['9.sun.sub', 1],
        ['9.bee.sub', 5],
      ])
    )

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback.sub.map((s) => s.id)).toEqual(['9.sun.sub', '9.bee.sub'])
  })

  it('keeps the repository order when the failure store is down (empty counts)', async () => {
    getEpisodeSourcesByEpisodeId.mockResolvedValue(rows)
    getFailureCounts.mockResolvedValue(new Map())

    const playback = await streamingService.getEpisodePlayback(10)

    expect(playback.sub.map((s) => s.id)).toEqual(['9.sun.sub', '9.bee.sub'])
    expect(playback.dub.map((s) => s.id)).toEqual(['9.sun.dub', '9.bee.dub'])
  })
})

describe('streamingService.handleStreamRequest — quality normalization', () => {
  it('normalizes the top-level manifest before signing its URIs', async () => {
    normalizePlaylistQuality.mockResolvedValue(
      '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1,RESOLUTION=1280x720\nlow.m3u8\n'
    )
    const { manifest } = signedPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(normalizePlaylistQuality).toHaveBeenCalledWith(
      expect.objectContaining({ sourceId: '9.sun.sub', baseUrl: MASTER_URL })
    )
    const body = await response.text()
    expect(body).toContain('RESOLUTION=1280x720')
    expect(body).not.toContain('low.m3u8')
  })

  it('leaves rewritten sub-requests untouched', async () => {
    const { manifest } = signedPath()
    const blob = seal('https://echomeadow.glowmoon.top/m/variant.m3u8')
    const path = `${manifest}/pl/${blob}`
    await streamingService.handleStreamRequest(manifestRequest(path), path)
    expect(normalizePlaylistQuality).not.toHaveBeenCalled()
  })
})

describe('streamingService.handleStreamRequest — edge cache headers', () => {
  const MEDIA = 'public, max-age=86400, s-maxage=86400, immutable'
  const segmentPath = () => {
    const { manifest } = signedPath()
    return `${manifest}/seg/${seal('https://echomeadow.glowmoon.top/m/seg-1.ts')}`
  }

  it('marks a full 200 segment as public and immutable', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('bytes', {
        status: 200,
        headers: { 'Content-Type': 'video/mp2t' },
      })
    )
    const path = segmentPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path),
      path
    )
    expect(response.headers.get('cache-control')).toBe(MEDIA)
  })

  it('never marks a 206 partial response as publicly cacheable', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('bytes', {
        status: 206,
        headers: {
          'Content-Type': 'video/mp2t',
          'Content-Range': 'bytes 0-4/100',
        },
      })
    )
    const path = segmentPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path, 'bytes=0-4'),
      path
    )
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('marks a 200 subtitle track as public and immutable', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('WEBVTT\n', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      })
    )
    const { manifest } = signedPath()
    const path = `${manifest}/vtt/${seal('https://subs5.strem.io/en/1')}`
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path),
      path
    )
    expect(response.headers.get('cache-control')).toBe(MEDIA)
  })

  it('gives playlists a short public TTL instead of no-store', async () => {
    const { manifest } = signedPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest
    )
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=60, s-maxage=300'
    )
  })

  it('keeps the CORS-free default headers of a passthrough segment', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response('bytes', {
        status: 200,
        headers: { 'Content-Type': 'video/mp2t', 'Content-Length': '5' },
      })
    )
    const path = segmentPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(path),
      path
    )
    expect(response.headers.get('accept-ranges')).toBe('bytes')
    expect(response.headers.get('content-length')).toBe('5')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
  })
})

describe('streamingService.handleStreamRequest — rendition choice', () => {
  it('serves only the chosen quality, with signed URIs', async () => {
    fetchUpstreamStream.mockResolvedValue(
      new Response(
        [
          '#EXTM3U',
          '#EXT-X-STREAM-INF:BANDWIDTH=5,RESOLUTION=1920x1080',
          '1080.m3u8',
          '#EXT-X-STREAM-INF:BANDWIDTH=2,RESOLUTION=1280x720',
          '720.m3u8',
        ].join('\n'),
        { headers: { 'Content-Type': 'application/vnd.apple.mpegurl' } }
      )
    )
    const { manifest } = signedPath()
    const response = await streamingService.handleStreamRequest(
      manifestRequest(manifest),
      manifest,
      { height: 720 }
    )
    const text = await response.text()
    expect(text).toContain('1280x720')
    expect(text).not.toContain('1920x1080')
    expect(text.match(/\/api\/stream\//g)).toHaveLength(1)
  })
})
