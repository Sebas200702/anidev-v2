/**
 * Unit tests for the signed manga image token.
 *
 * @module domains/manga/__tests__/services/manga-image-token
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    STREAM_SIGNING_SECRET: 'x'.repeat(32) as string | undefined,
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const { mintMangaImageToken, verifyMangaImageToken } = await import(
  '@manga/services/manga-image-token'
)

const NOW = 1_700_000_000_000

beforeEach(() => {
  envMock.env.STREAM_SIGNING_SECRET = 'x'.repeat(32)
})

describe('manga image token', () => {
  it('round-trips the upstream url and headers', () => {
    const token = mintMangaImageToken(
      {
        url: 'https://cdn.example/p/1.webp',
        headers: { Referer: 'https://s/' },
      },
      NOW
    )
    expect(verifyMangaImageToken(token, NOW + 1000)).toEqual({
      url: 'https://cdn.example/p/1.webp',
      headers: { Referer: 'https://s/' },
    })
  })

  it('produces a url-safe token', () => {
    const token = mintMangaImageToken(
      { url: 'https://cdn.example/a?b=c&d=e' },
      NOW
    )
    expect(token).toMatch(/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/)
  })

  it('rejects a tampered payload', () => {
    const token = mintMangaImageToken({ url: 'https://cdn.example/1.jpg' }, NOW)
    const [payload, signature] = token.split('.')
    const forged = `${payload.slice(0, -2)}AA.${signature}`
    expect(() => verifyMangaImageToken(forged, NOW)).toThrow(
      expect.objectContaining({ code: 'SIGNATURE_INVALID' })
    )
  })

  it('rejects an expired token', () => {
    const token = mintMangaImageToken({ url: 'https://cdn.example/1.jpg' }, NOW)
    expect(() =>
      verifyMangaImageToken(token, NOW + 7 * 60 * 60 * 1000)
    ).toThrow(expect.objectContaining({ code: 'SIGNATURE_INVALID' }))
  })

  it('rejects malformed tokens', () => {
    expect(() => verifyMangaImageToken('nope', NOW)).toThrow(
      expect.objectContaining({ code: 'SIGNATURE_INVALID' })
    )
  })

  it('refuses non-http urls when minting', () => {
    expect(() =>
      mintMangaImageToken({ url: 'file:///etc/passwd' }, NOW)
    ).toThrow()
  })

  it('is not configured without the signing secret', () => {
    envMock.env.STREAM_SIGNING_SECRET = undefined
    expect(() =>
      mintMangaImageToken({ url: 'https://cdn.example/1.jpg' }, NOW)
    ).toThrow(expect.objectContaining({ code: 'STREAM_NOT_CONFIGURED' }))
  })
})
