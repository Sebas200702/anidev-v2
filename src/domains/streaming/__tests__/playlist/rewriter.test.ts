/**
 * Unit tests for the m3u8 playlist rewriter.
 *
 * @module domains/streaming/__tests__/playlist/rewriter
 * @remarks
 * Covers master and media playlists, absolute/relative/keeply-proxied URIs,
 * tag attribute rewriting (`URI="..."`), and kind classification. Rewritten
 * URIs are origin-relative signed proxy paths that inherit the manifest's
 * sourceId/expiry/hmac signature.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { seal, unseal } = await import('@streaming/crypto')
const { rewritePlaylist, classifyStreamKind } = await import(
  '@streaming/playlist'
)

beforeEach(() => {
  envMock.env.MIRURO_SEAL_KEY = 'a54d389c18527d9fd3e7f0643e27edbe'
})

const MANIFEST_BASE = 'https://echomeadow.glowmoon.top/m/master.m3u8'
const CONTEXT = { sourceId: '42', expiry: '1700086400', hmac: 'a'.repeat(64) }

/** Master playlist as the keeply proxy serves it (absolute keeply URIs). */
const MASTER_FROM_KEEPLY = [
  '#EXTM3U',
  '#EXT-X-VERSION:3',
  '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",DEFAULT=YES,AUTOSELECT=YES,FORCED=NO,LANGUAGE="en",URI="https://s1.keeply.top/zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHEYgylfmNK_OXRxFcNEouIkywK_iA3Tv7l1cUACx_Ui5AoCah8Nkr759aSUQkS2o7BflypKGoZ-uPUxVFcF9XdlHkOsnIiGPg~zTlM7GtoUrCgk4IJEESVkQ/sub.vtt"',
  '#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080,SUBTITLES="subs"',
  'https://s1.keeply.top/zTlM7GtoUrC2hJgLU0KM2so6Fvt0PQryvIieSkpInZHIYnnLNTAprJCDyScKYbT24AhI-iETGfKxiZpXT3GHxOsSSv50AA6pl46zVVptssrieXTyfyQ08KqJlQhJU6OO6D8V9FNqL_uyyqkoaheu39cjTOxbFCzWi9aSFkpltMrjPlyvRwMz9qOWvhVmH7LY7HRgwyk3BfrnrrkMYXff3f96XNJtFhbX66qWIgkVmNLheGzDWWUI1pGCwyFEEpz6yQR09ygqN8XhtKkVUUOK-dE7adVMEyT6srW2CE5Q2o3xHn-xIThMpp2skQEKULTI8SZ65nIwJ-Wr36YecXSl5MkSeq5QEx_XkNfDPXJKtdzMJ0Kqcz4X9f6pxw1XTLTHkHlU6y0aS_mprMNVcX6F7ukCT9lzM0_R4oWUIGdKtcicCFz1dx8O1Z2JlUlKRazWnCdozVEZCvKJ1KQQWUna384pVaVhP0nloYqlHW4fnu-LIAvpIA~zTlM7GtoUrCgk4IJEESVkQ/pl.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720',
  '720.m3u8',
].join('\n')

/** Media playlist in provider-relative form. */
const MEDIA_PLAYLIST = [
  '#EXTM3U',
  '#EXT-X-VERSION:3',
  '#EXT-X-TARGETDURATION:6',
  '#EXT-X-MAP:URI="init.mp4"',
  '#EXTINF:6.000,',
  'seg-1.ts',
  '#EXTINF:6.000,',
  'https://calmgrove.example/svc/seg-2.ts',
  '#EXT-X-KEY:METHOD=AES-128,URI="https://keys.example/key1",IV=0x9c7db8778570d05c3177c349fdce8f96',
  '#EXTINF:6.000,',
  'seg-3.ts',
  '#EXT-X-ENDLIST',
].join('\n')

/** Extracts the sealed blob from a rewritten `/api/stream/...` URI line. */
const blobOf = (uriLine: string): string => uriLine.split('/')[7]

const rewrittenUriLines = (output: string): string[] =>
  output.split('\n').filter((line) => line.startsWith('/api/stream/'))

describe('classifyStreamKind', () => {
  it('reads the explicit kind suffix off keeply URLs', () => {
    expect(classifyStreamKind('https://s1.keeply.top/abc/pl.m3u8')).toBe('pl')
    expect(classifyStreamKind('https://s1.keeply.top/abc/seg.jpg')).toBe('seg')
    expect(classifyStreamKind('https://s2.keeply.top/abc/sub.vtt')).toBe('vtt')
  })

  it('classifies provider URLs by extension', () => {
    expect(classifyStreamKind('https://h/x/m/file.m3u8')).toBe('pl')
    expect(classifyStreamKind('https://h/a/sha.jpeg')).toBe('vtt')
    expect(classifyStreamKind('https://h/a/file.vtt')).toBe('vtt')
    expect(classifyStreamKind('https://h/m/abc.mp4')).toBe('seg')
    expect(classifyStreamKind('https://h/m/opaque-token')).toBe('seg')
  })

  it('reads a playlist extension carried in the query (knob CDN)', () => {
    expect(
      classifyStreamKind(
        'https://hlsxst2.winghoster.site/cdn/092e3d2d?t.m3u8&v.m3u8'
      )
    ).toBe('pl')
    expect(classifyStreamKind('https://h/cdn/abc?v.m3u8')).toBe('pl')
  })

  it('lets a real file extension in the path win over the query', () => {
    expect(classifyStreamKind('https://h/seg-1.ts?v.m3u8')).toBe('seg')
    expect(classifyStreamKind('https://h/cdn/abc?token=1')).toBe('seg')
  })
})

describe('rewritePlaylist — master playlist from the keeply proxy', () => {
  it('rewrites every URI to a signed proxy path inheriting the manifest signature', () => {
    const output = rewritePlaylist(MASTER_FROM_KEEPLY, MANIFEST_BASE, CONTEXT)
    const lines = output.split('\n')

    expect(lines[0]).toBe('#EXTM3U')
    expect(lines[2]).toMatch(
      /URI="\/api\/stream\/42\/1700086400\/a{64}\/vtt\/[A-Za-z0-9_-]+"/
    )
    const variantUri = rewrittenUriLines(output)[0]
    expect(variantUri).toMatch(
      /^\/api\/stream\/42\/1700086400\/a{64}\/pl\/[A-Za-z0-9_-]+$/
    )
    // No keeply or provider URL may leak to the client.
    expect(output).not.toContain('keeply.top')
    expect(output).not.toContain('echomeadow')
  })

  it('seals the unwrapped upstream URL so serve time can unseal it', () => {
    const output = rewritePlaylist(MASTER_FROM_KEEPLY, MANIFEST_BASE, CONTEXT)
    const blob = blobOf(rewrittenUriLines(output)[0])
    // Round-trip: the blob unseals to the exact captured upstream media URL.
    expect(unseal(blob)).toBe(
      'https://echomeadow.glowmoon.top/m/AW-bT3Cd9C4FYHEEpf9Admbnj3qVjzN_rblRs6DiC1dJ_tG4LngvIoynelwtN0Mr-hK8Rda-YLT0CarntpCFQIX1brtBYtFsd3_QNipqNqX8_fI9X_1exe4IIh_P2cZ7dNuDkH8MfF72ulD5T_A7uIBe3Ez5qDlILk0xJZ2SYqodgGtvQITAYeaRFlpw73TSG-9j19NKae4wYvTkBzjbZzx8VzOSHZl_B2HAbHC03YLmXbijz6kljj-N7iikYy54lw5H6fzK31OYhPLOwEka2N1bdDYmXv9EdioMsJNne-tbAh9jPQIKwmZ3Ttgn7akdm9ym4zrmUyP8sQ.m3u8'
    )
  })

  it('resolves relative URIs against the manifest upstream base', () => {
    const output = rewritePlaylist(MASTER_FROM_KEEPLY, MANIFEST_BASE, CONTEXT)
    // The rewritten path carries only the sealed blob, so target the second
    // rewritten URI line (the relative `720.m3u8` variant) and unseal it.
    const relative720 = rewrittenUriLines(output)[1]
    expect(unseal(blobOf(relative720))).toBe(
      'https://echomeadow.glowmoon.top/m/720.m3u8'
    )
  })

  it('keeps plain comments and tag attributes other than URI untouched', () => {
    const output = rewritePlaylist(MASTER_FROM_KEEPLY, MANIFEST_BASE, CONTEXT)
    expect(output).toContain('#EXT-X-VERSION:3')
    expect(output).toContain('GROUP-ID="subs"')
    expect(output).toContain('BANDWIDTH=5500000')
    expect(output).toContain('SUBTITLES="subs"')
  })
})

describe('rewritePlaylist — media playlist', () => {
  it('rewrites segment lines, EXT-X-KEY and EXT-X-MAP URIs', () => {
    const output = rewritePlaylist(MEDIA_PLAYLIST, MANIFEST_BASE, CONTEXT)
    const lines = output.split('\n')

    expect(lines[3]).toMatch(
      /^#EXT-X-MAP:URI="\/api\/stream\/42\/1700086400\/a{64}\/seg\/[A-Za-z0-9_-]+"$/
    )
    expect(lines.find((line) => line.startsWith('#EXT-X-KEY'))).toMatch(
      /URI="\/api\/stream\/42\/1700086400\/a{64}\/seg\/[A-Za-z0-9_-]+"/
    )
    const segmentLines = rewrittenUriLines(output)
    expect(segmentLines).toHaveLength(3)
    expect(segmentLines.every((line) => line.includes('/seg/'))).toBe(true)
    expect(output).not.toContain('keys.example')
    expect(output).not.toContain('calmgrove.example')
  })

  it('keeps EXTINF durations, IV params and end tags untouched', () => {
    const output = rewritePlaylist(MEDIA_PLAYLIST, MANIFEST_BASE, CONTEXT)
    expect(output).toContain('#EXTINF:6.000,')
    expect(output).toContain('IV=0x9c7db8778570d05c3177c349fdce8f96')
    expect(output).toContain('#EXT-X-TARGETDURATION:6')
    expect(output).toContain('#EXT-X-ENDLIST')
  })

  it('unseals rewritten blobs back to the resolved upstream URLs', () => {
    const output = rewritePlaylist(MEDIA_PLAYLIST, MANIFEST_BASE, CONTEXT)
    const mapLine = output.split('\n')[3]
    const mapBlob = mapLine.match(/seg\/([A-Za-z0-9_-]+)"/)?.[1] ?? ''
    expect(unseal(mapBlob)).toBe('https://echomeadow.glowmoon.top/m/init.mp4')
    const absoluteSeg = rewrittenUriLines(output)[1]
    expect(unseal(blobOf(absoluteSeg))).toBe(
      'https://calmgrove.example/svc/seg-2.ts'
    )
  })

  it('fails with a typed domain error when a URI cannot resolve', () => {
    const broken = `${MEDIA_PLAYLIST}\nhttp://\n`
    expect(() => rewritePlaylist(broken, MANIFEST_BASE, CONTEXT)).toThrow(
      DomainError
    )
    let code = 'DID_NOT_THROW'
    try {
      rewritePlaylist(broken, MANIFEST_BASE, CONTEXT)
    } catch (error) {
      code = (error as { code?: string }).code ?? 'NO_CODE'
    }
    expect(code).toBe('STREAM_SOURCE_INVALID')
  })
})

describe('rewritePlaylist — golden cross-check via the crypto unit', () => {
  it('seals with the same key the scraper goldens were produced with', () => {
    expect(seal('https://strm.cx/')).toBe('zTlM7GtoUrCgk4IJEESVkQ')
  })
})
