/**
 * @module server/__tests__/compress-stream
 */
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { compressStreamText } from '../compress-stream'

const BASE = 'http://localhost/api/stream/42/1700086400/abc'
const BODY = '#EXTM3U\n'.repeat(400)
const CACHE = 'public, max-age=60, s-maxage=300'
const PLAYLIST = 'application/vnd.apple.mpegurl'

const run = (
  encoding: string | null,
  {
    url = BASE,
    body = BODY,
    type = PLAYLIST,
    status = 200,
    headers = {} as Record<string, string>,
    requestHeaders = {} as Record<string, string>,
    method = 'GET',
  } = {}
) =>
  compressStreamText(
    new Request(url, {
      method,
      headers: {
        ...requestHeaders,
        ...(encoding === null ? {} : { 'accept-encoding': encoding }),
      },
    }),
    new Response(body, {
      status,
      headers: { 'Content-Type': type, 'Cache-Control': CACHE, ...headers },
    })
  )

const bytes = async (response: Response) =>
  Buffer.from(await response.arrayBuffer())

describe('compressStreamText', () => {
  it('sends br, keeping Cache-Control and declaring the length', async () => {
    const res = await run('gzip, br')
    expect(res.headers.get('content-encoding')).toBe('br')
    expect(res.headers.get('vary')).toBe('Accept-Encoding')
    expect(res.headers.get('cache-control')).toBe(CACHE)
    const sent = await bytes(res)
    expect(res.headers.get('content-length')).toBe(String(sent.length))
    expect(brotliDecompressSync(sent).toString()).toBe(BODY)
  })

  it('sends gzip to a client without br', async () => {
    for (const header of ['gzip', 'br;q=0, gzip']) {
      const res = await run(header)
      expect(res.headers.get('content-encoding')).toBe('gzip')
      expect(gunzipSync(await bytes(res)).toString()).toBe(BODY)
    }
  })

  it('sends plain bytes, still varying, without Accept-Encoding', async () => {
    for (const header of [null, 'br;q=0', 'identity']) {
      const res = await run(header)
      expect(res.headers.get('content-encoding')).toBeNull()
      expect(res.headers.get('vary')).toBe('Accept-Encoding')
      expect(await res.text()).toBe(BODY)
    }
  })

  it('leaves a small body plain', async () => {
    const res = await run('br', { body: '#EXTM3U\n' })
    expect(res.headers.get('content-encoding')).toBeNull()
    expect(await res.text()).toBe('#EXTM3U\n')
  })

  it('compresses subtitles and storyboards', async () => {
    for (const kind of ['vtt', 'sb', 'pl']) {
      const res = await run('br', {
        url: `${BASE}/${kind}/blob`,
        type: kind === 'pl' ? PLAYLIST : 'text/vtt; charset=utf-8',
      })
      expect(res.headers.get('content-encoding'), kind).toBe('br')
    }
  })

  it.each([
    ['a segment', { url: `${BASE}/seg/blob`, type: 'text/vtt' }],
    ['the mp4 variant', { url: `${BASE}/full`, type: 'video/mp4' }],
    ['other media', { type: 'video/mp2t' }],
    ['a partial answer', { status: 206 }],
    ['an error', { status: 503 }],
    ['a range request', { requestHeaders: { range: 'bytes=0-9' } }],
    ['an encoded body', { headers: { 'Content-Encoding': 'gzip' } }],
    ['another route', { url: 'http://localhost/api/user/me' }],
    ['a POST', { method: 'POST' }],
  ])('never touches %s', async (_name, options) => {
    const res = await run('br', options)
    expect(res.headers.get('vary')).toBeNull()
    expect(res.headers.get('content-encoding')).not.toBe('br')
    expect(await res.text()).toBe(BODY)
  })
})
